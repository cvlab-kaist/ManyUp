dependencies = ["torch"]

import torch

from manyup import ManyUp

# release asset of https://github.com/cvlab-kaist/ManyUp (tag v1.0)
WEIGHTS_URL = "https://github.com/cvlab-kaist/ManyUp/releases/download/v1.0/manyup.pth"


def manyup(pretrained: bool = True, weights: str = None, device="cpu", **kwargs):
    """ManyUp trained with DINOv3 ViT-H+/16 and four other backbones; usable with any frozen encoder's features.

    weights: a local path or URL of a release checkpoint; default: WEIGHTS_URL (CC BY-NC 4.0, non-commercial use).
    """
    model = ManyUp(**kwargs)
    if pretrained:
        src = weights or WEIGHTS_URL
        if src is None:
            raise ValueError("no ManyUp weights URL is set yet; pass weights=<path or URL>")
        if str(src).startswith(("http://", "https://")):
            state = torch.hub.load_state_dict_from_url(src, map_location="cpu", progress=True)
        else:
            state = torch.load(src, map_location="cpu", weights_only=True)
        model.load_state_dict(state["model"] if "model" in state else state, strict=True)
    return model.eval().to(device)
