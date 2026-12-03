from .geometry import normalize_scene
from .model import ManyUp

__all__ = ["ManyUp", "normalize_scene", "load_manyup"]


def load_manyup(checkpoint: str, map_location="cpu", **kwargs) -> ManyUp:
    """Build ManyUp and load a release checkpoint (a state dict or {"model": state_dict, "config": {...}})."""
    import torch

    state = torch.load(checkpoint, map_location=map_location, weights_only=True)
    config = state.get("config", {}) if isinstance(state, dict) and "model" in state else {}
    model = ManyUp(**{**config, **kwargs})
    model.load_state_dict(state["model"] if "model" in state else state, strict=True)
    return model.eval()
