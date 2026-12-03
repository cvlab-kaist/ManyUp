"""Optional helpers for the inputs ManyUp was trained with. Neither model is part of this package: install them
separately and follow their licenses.

  DINOv3 (https://github.com/facebookresearch/dinov3): low-resolution features. ManyUp is feature-agnostic; any
      frozen encoder's (B, S, C, h, w) patch features can be passed instead.
  VGGT-Omega (https://vggt-omega.github.io): per-pixel world points and confidences for a set of unposed views.
      Any pointmaps in one shared frame per scene can be used instead (e.g. ground-truth depth + poses, see
      `unproject_depth`).
"""
from __future__ import annotations

import torch
import torch.nn as nn

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


def to_unit_rgb(images: torch.Tensor) -> torch.Tensor:
    """ImageNet-normalised images -> RGB in [0, 1]."""
    shape = (1,) * (images.dim() - 3) + (3, 1, 1)
    mean = torch.tensor(IMAGENET_MEAN, device=images.device, dtype=images.dtype).view(shape)
    std = torch.tensor(IMAGENET_STD, device=images.device, dtype=images.dtype).view(shape)
    return (images * std + mean).clamp(0, 1)


@torch.no_grad()
def dinov3_features(model: nn.Module, images: torch.Tensor) -> torch.Tensor:
    """Patch tokens of a DINOv3 backbone after its final norm, the features ManyUp was trained on.

    model: a DINOv3 ViT, e.g. torch.hub.load("facebookresearch/dinov3", "dinov3_vith16plus", weights=...)
    images: (B, S, 3, H, W) ImageNet-normalised (H, W multiples of the patch size; ManyUp was trained at 512)
    returns (B, S, C, H / 16, W / 16)
    """
    b, s = images.shape[:2]
    (tokens,) = model.get_intermediate_layers(images.flatten(0, 1), n=1, reshape=True, norm=True)
    return tokens.view(b, s, *tokens.shape[1:])


def unproject_depth(depth: torch.Tensor, extrinsics: torch.Tensor, intrinsics: torch.Tensor) -> torch.Tensor:
    """(B, S, H, W) depth, (B, S, 3, 4) camera-from-world extrinsics (OpenCV), (B, S, 3, 3) intrinsics with pixel
    centres at (u + 0.5, v + 0.5) -> (B, S, 3, H, W) world points."""
    b, s, h, w = depth.shape
    v, u = torch.meshgrid(torch.arange(h, device=depth.device, dtype=depth.dtype),
                          torch.arange(w, device=depth.device, dtype=depth.dtype), indexing="ij")
    uv1 = torch.stack([u + 0.5, v + 0.5, torch.ones_like(u)], dim=0).view(1, 1, 3, h * w)
    cam = (torch.linalg.inv(intrinsics.to(depth.dtype)) @ uv1) * depth.view(b, s, 1, h * w)
    rot, tr = extrinsics[..., :3, :3].to(depth.dtype), extrinsics[..., :3, 3:].to(depth.dtype)
    return (rot.transpose(-1, -2) @ (cam - tr)).view(b, s, 3, h, w)


class VGGTOmegaPointmaps(nn.Module):
    """World pointmaps and confidences from VGGT-Omega (needs the `vggt_omega` package and a checkpoint).

    forward(images) with images (B, S, 3, H, W) ImageNet-normalised -> (points (B, S, 3, H, W), weights (B, S, H, W)),
    the confidence-weighted geometry ManyUp was trained with (it normalises the scene scale itself).
    """

    def __init__(self, checkpoint: str, device="cuda"):
        super().__init__()
        from vggt_omega.models import VGGTOmega
        from vggt_omega.utils.pose_enc import encoding_to_camera

        self._encoding_to_camera = encoding_to_camera
        with torch.device(device):                   # build on the target device: CPU weight init of 1B params is slow
            model = VGGTOmega()
        model.load_state_dict(torch.load(checkpoint, map_location=device))
        self.model = model.eval().requires_grad_(False).to(device)

    @torch.no_grad()
    def forward(self, images: torch.Tensor):
        rgb = to_unit_rgb(images)
        pred = self.model(rgb)
        extrinsics, intrinsics = self._encoding_to_camera(pred["pose_enc"], tuple(rgb.shape[-2:]))
        depth, conf = pred["depth"], pred["depth_conf"]
        depth = depth.squeeze(-1) if depth.dim() == 5 else depth
        conf = conf.squeeze(-1) if conf.dim() == 5 else conf
        points = unproject_depth(depth.float(), extrinsics.float(), intrinsics.float())
        return points, conf.float().clamp_min(0.0)
