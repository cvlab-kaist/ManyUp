<p align="center">
  <h1 align="center">ManyUp: Multi-View Any Feature Upsampling</h1>
  <p align="center">
    <a href="https://hdeori.github.io/">Hyeonseo&nbsp;Yu</a><sup>*</sup>
    ·
    <a href="https://hyunahko.github.io/">Hyunah&nbsp;Ko</a><sup>*</sup>
    ·
    <a href="https://mungyeom011.github.io/">Mungyeom&nbsp;Kim</a><sup>*</sup>
    ·
    <a href="https://crepejung00.github.io/">Jaewoo&nbsp;Jung</a>
    ·
    <a href="https://hg010303.github.io/">Honggyu&nbsp;An</a>
    <br>
    <a href="https://mskwak01.github.io/">Minseop&nbsp;Kwak</a>
    ·
    <a href="https://onground-korea.github.io/">Jisang&nbsp;Han</a>
    ·
    <a href="https://yejich.github.io/">Yeji&nbsp;Choi</a>
    ·
    <a href="https://sites.google.com/view/minjeon/home">Minkyeong&nbsp;Jeon</a>
    ·
    <a href="https://cvlab.kaist.ac.kr/">Seungryong&nbsp;Kim</a><sup>†</sup>
  </p>
  <h4 align="center">KAIST AI</h4>

  <p align="center"><sup>*</sup>Co-first author, <sup>†</sup>Corresponding author</p>
</p>

<p align="center">
  <a href="https://cvlab-kaist.github.io/ManyUp/"><img src="https://img.shields.io/badge/Project-Page-blue" /></a>
  <a href="https://arxiv.org/abs/2612.10935"><img src="https://img.shields.io/badge/arXiv-2612.10935-b31b1b" /></a>
  <a href="https://github.com/cvlab-kaist/ManyUp/releases/tag/v1.0"><img src="https://img.shields.io/badge/Weights-v1.0-yellow" /></a>
  <a href="https://huggingface.co/hdeori/ManyUp"><img src="https://img.shields.io/badge/🤗 Model-Hugging Face-yellow" /></a>
</p>

<p align="center">
  <img src="assets/teaser.jpg" width="100%" />
</p>

## News

- **2026-12-04**: Paper released on [arXiv](https://arxiv.org/abs/2612.10935).
- **2026-12-04**: Initial code and model release (inference).

## Overview

<p align="center">
  <img src="assets/architecture.png" alt="ManyUp architecture and geometry-aware attention" width="100%" />
</p>

**ManyUp** (**M**ulti-view **Any** Feature **Up**sampling) is a feature-agnostic framework that jointly upsamples and
aggregates multi-view features from any frozen visual foundation model (VFM) in a single feed-forward pass. Instead of
learning correspondences implicitly with all-to-all cross-view attention, ManyUp uses dense 3D pointmaps from geometric
foundation models as an explicit bridge across views: each high-resolution pixel query attends to its *K* nearest 3D
patches across all views, with **3D RoPE** and a **3D patch-extent** bias making the attention geometry-aware.

- **Feature-agnostic**: trained once, it generalizes zero-shot to unseen VFMs, whatever their channel count
- **Native feature space**: the original VFM tokens serve as attention values, so the upsampled features stay in the
  encoder's own space and plug into existing heads and text embeddings unchanged
- **Cross-view consistent**: one softmax over the 3D neighborhood fuses evidence from every view that sees a surface
- **Scalable**: 845k parameters, with a nearly constant per-view cost as views are added

### 🚀 What to Expect
- [x] Inference code and pretrained weights (pip and torch.hub)
- [x] Demo on your own images
- [ ] Training code
- [ ] Evaluation code

## Installation

Our code is developed with PyTorch 2.9 and Python 3.12 (PyTorch 2.4 or newer is required).

```bash
pip install git+https://github.com/cvlab-kaist/ManyUp.git
```

The demo and the example below also use two models that are not part of this repository and come under their own
licenses:

* [DINOv3](https://github.com/facebookresearch/dinov3) for the low-resolution features (ViT-H+/16 weights).
* [VGGT-Omega](https://vggt-omega.github.io) for the pointmaps: install its package and request access to the
  checkpoint on [Hugging Face](https://huggingface.co/facebook/VGGT-Omega).

## Pretrained Weights

`manyup.pth` (3.4 MB) is attached to the [v1.0 release](https://github.com/cvlab-kaist/ManyUp/releases/tag/v1.0) and is also
available on Hugging Face ([hdeori/ManyUp](https://huggingface.co/hdeori/ManyUp)); torch.hub downloads it automatically:

```python
import torch
manyup = torch.hub.load("cvlab-kaist/ManyUp", "manyup")
```

One model serves every encoder. It was trained with DINOv3 ViT-H+/16 together with DINOv2 ViT-S/14 (reg), CLIP
ViT-B/16, SigLIP 2 ViT-B/16 and PixelCLIP features, on ScanNet++, Hypersim, DL3DV, CO3D, BlendedMVS and Objaverse.

## Usage

```python
import torch
from manyup import load_manyup
from manyup.backbones import VGGTOmegaPointmaps, dinov3_features

manyup = torch.hub.load("cvlab-kaist/ManyUp", "manyup").cuda()       # or load_manyup("manyup.pth").cuda()
dinov3 = torch.hub.load("facebookresearch/dinov3", "dinov3_vith16plus", weights="dinov3_vith16plus.pth").cuda().eval()
geometry = VGGTOmegaPointmaps("vggt_omega_1b_512.pt", device="cuda")

# images: (B, S, 3, 512, 512), ImageNet-normalised; S views of one scene per batch element
with torch.inference_mode():
    points, weights = geometry(images)                         # (B, S, 3, 512, 512), (B, S, 512, 512)
    lr = dinov3_features(dinov3, images)                       # (B, S, 1280, 32, 32)
    hr = manyup(images, lr, points, weights, output_size=256)  # (B, S, 1280, 256, 256)
```

`ManyUp.forward(images, features, points, weights=None, output_size=None, query_index=None)`:

| argument | shape | |
|---|---|---|
| `images` | (B, S, 3, H, W) | RGB, ImageNet-normalised; trained at 512 x 512 |
| `features` | (B, S, C, h, w) | low-resolution features of any frozen encoder; the output stays in this space |
| `points` | (B, S, 3, H, W) | per-pixel 3D points in one frame per scene, any scale (normalised inside) |
| `weights` | (B, S, H, W) | per-pixel confidence: VGGT-Omega's depth confidence, or 1 / 0 for valid / missing depth |
| `output_size` | int or (Ho, Wo) | a multiple of (h, w); default: the image size |
| `query_index` | B*S index tensors | optional: compute only these output pixels (flat index y * Wo + x) |

With ground-truth geometry, `manyup.backbones.unproject_depth(depth, extrinsics, intrinsics)` turns depth maps and
camera-from-world poses into `points`. Each pixel attends to `top_k = 2048` patches, as in training;
`ManyUp(top_k=...)` trades accuracy for memory.

## Demo

```bash
python demo.py --images view1.jpg view2.jpg view3.jpg view4.jpg --manyup manyup.pth \
    --dinov3 dinov3_vith16plus.pth --vggt vggt_omega_1b_512.pt --out out/
```

writes `out/pca.png`: the input views (top), their low-resolution DINOv3 features (middle) and the ManyUp features
(bottom), coloured with one PCA basis shared by all views.

<p align="center">
  <img src="assets/demo.jpg" alt="Demo output: four views, their DINOv3 features and the ManyUp features" width="80%">
</p>

## Citation

```bibtex
@article{yu2026manyup,
  title   = {ManyUp: Multi-View Any Feature Upsampling},
  author  = {Yu, Hyeonseo and Ko, Hyunah and Kim, Mungyeom and Jung, Jaewoo and An, Honggyu and Kwak, Minseop and Han, Jisang and Choi, Yeji and Jeon, Minkyeong and Kim, Seungryong},
  journal = {arXiv preprint arXiv:2612.10935},
  year    = {2026}
}
```

## Acknowledgement

We thank the authors of [AnyUp](https://github.com/wimmerth/anyup), whose feature-agnostic query and key encoders
ManyUp builds on (its `ResBlock` and `LearnedFeatureUnification` layers are adapted in `manyup/layers.py`, CC BY 4.0),
and the authors of [VGGT-Omega](https://vggt-omega.github.io) and [DINOv3](https://github.com/facebookresearch/dinov3).

## License

The code is released under the Apache-2.0 license (see `LICENSE`). The pretrained weights are released under
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) for non-commercial use, since they were trained on
non-commercial data (DL3DV, CO3D, ScanNet++) and with VGGT-Omega pointmaps (FAIR Noncommercial Research License).
DINOv3 and VGGT-Omega are not distributed here and keep their own licenses.
