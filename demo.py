#!/usr/bin/env python
"""Upsample DINOv3 features of a few views of one scene with ManyUp and save a PCA visualisation.

    python demo.py --images a.jpg b.jpg c.jpg d.jpg --manyup manyup.pth \
        --dinov3 /path/to/dinov3_vith16plus_pretrain_lvd1689m-7c1da9a5.pth --vggt /path/to/vggt_omega_1b_512.pt --out out/

Every image is centre-cropped to a square and resized to 512 x 512 (the training resolution); the DINOv3 tokens
(32 x 32) are upsampled 8x to 256 x 256 for all views jointly. Writes out/pca.png (RGB, low-res and ManyUp rows, one
PCA basis shared by all views) and, with --save-features, out/features.pt.
"""
import argparse
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

from manyup import load_manyup
from manyup.backbones import IMAGENET_MEAN, IMAGENET_STD, VGGTOmegaPointmaps, dinov3_features


def load_views(paths, size=512):
    views = []
    for p in paths:
        im = Image.open(p).convert("RGB")
        s = min(im.size)
        left, top = (im.width - s) // 2, (im.height - s) // 2
        im = im.crop((left, top, left + s, top + s)).resize((size, size), Image.BICUBIC)
        x = torch.from_numpy(np.asarray(im, dtype=np.float32) / 255.0).permute(2, 0, 1)
        views.append((x - torch.tensor(IMAGENET_MEAN).view(3, 1, 1)) / torch.tensor(IMAGENET_STD).view(3, 1, 1))
    return torch.stack(views)[None]                                     # (1, S, 3, 512, 512)


def pca_rgb(maps, n_sample=50000, seed=0):
    """maps: list of (S, C, h, w) on any device -> list of (S, h, w, 3) uint8, one PCA basis fitted on a random sample
    of all their pixels (L2-normalised per pixel; 0.5-99.5 percentile range)."""
    g = torch.Generator().manual_seed(seed)
    sample = []
    for m in maps:
        flat = m.flatten(2).transpose(1, 2).reshape(-1, m.shape[1])
        pick = torch.randperm(flat.shape[0], generator=g)[:n_sample].to(flat.device)
        sample.append(F.normalize(flat[pick].float(), dim=1))
    sample = torch.cat(sample)
    mean = sample.mean(0, keepdim=True)
    xc = (sample - mean).double()
    basis = torch.linalg.eigh(xc.T @ xc)[1][:, -3:].flip(1).float()            # top-3 principal directions
    proj = (sample - mean) @ basis
    lo, hi = proj.quantile(0.005, dim=0), proj.quantile(0.995, dim=0)
    out = []
    for m in maps:
        x = F.normalize(m.float(), dim=1)
        y = torch.einsum("schw,ck->shwk", x - mean.view(1, -1, 1, 1), basis)
        out.append(((y - lo) / (hi - lo)).clamp(0, 1).mul(255).round().byte().cpu().numpy())
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--images", nargs="+", required=True)
    ap.add_argument("--manyup", required=True, help="ManyUp checkpoint")
    ap.add_argument("--dinov3", required=True, help="DINOv3 ViT-H+/16 weights")
    ap.add_argument("--dinov3-repo", default="facebookresearch/dinov3", help="torch.hub repo: GitHub name or a local clone")
    ap.add_argument("--vggt", required=True, help="VGGT-Omega checkpoint (vggt_omega_1b_512.pt)")
    ap.add_argument("--out", type=Path, default=Path("out"))
    ap.add_argument("--output-size", type=int, default=256)
    ap.add_argument("--save-features", action="store_true")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    cli = ap.parse_args()
    dev = torch.device(cli.device)
    cli.out.mkdir(parents=True, exist_ok=True)

    images = load_views(cli.images).to(dev)
    geometry = VGGTOmegaPointmaps(cli.vggt, device=dev)
    local = Path(cli.dinov3_repo).is_dir()
    with torch.device(dev):                          # build on the target device: CPU weight init of 840M params is slow
        dinov3 = torch.hub.load(cli.dinov3_repo, "dinov3_vith16plus", source="local" if local else "github", pretrained=False)
    dinov3.load_state_dict(torch.load(cli.dinov3, map_location=dev), strict=True)
    dinov3 = dinov3.eval().to(dev)
    manyup = load_manyup(cli.manyup).to(dev)

    with torch.inference_mode():
        points, weights = geometry(images)
        amp = torch.autocast(dev.type, dtype=torch.bfloat16, enabled=dev.type == "cuda")
        with amp:
            lr = dinov3_features(dinov3, images).float()
            hr = manyup(images, lr, points, weights, output_size=cli.output_size).float()

    s = images.shape[1]
    rgb = F.interpolate(images[0] * torch.tensor(IMAGENET_STD, device=dev).view(3, 1, 1)
                        + torch.tensor(IMAGENET_MEAN, device=dev).view(3, 1, 1), size=cli.output_size, mode="area")
    rgb = (rgb.clamp(0, 1).permute(0, 2, 3, 1).cpu().numpy() * 255).round().astype(np.uint8)
    lr_up = F.interpolate(lr[0], size=cli.output_size, mode="nearest")
    pca_lr, pca_hr = pca_rgb([lr_up, hr[0]])
    rows = [np.concatenate(list(r), axis=1) for r in (rgb, pca_lr, pca_hr)]
    Image.fromarray(np.concatenate(rows, axis=0)).save(cli.out / "pca.png")
    if cli.save_features:
        torch.save({"lr": lr.cpu(), "hr": hr.cpu()}, cli.out / "features.pt")
    print(f"{s} views -> {cli.out / 'pca.png'} (rows: RGB, low-res, ManyUp)")


if __name__ == "__main__":
    main()
