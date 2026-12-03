"""Building blocks of ManyUp.

`ResBlock` and `LearnedFeatureUnification` are adapted from AnyUp (Wimmer et al., https://github.com/wimmerth/anyup,
CC BY 4.0), reduced to the configuration ManyUp uses; `RoPE3D` is ManyUp's 3D rotary position embedding.
"""
from __future__ import annotations

import math

import torch
import torch.nn as nn
import torch.nn.functional as F


class ResBlock(nn.Module):
    """Pre-norm residual block of two 1x1 convolutions (AnyUp)."""

    def __init__(self, channels: int):
        super().__init__()
        self.block = nn.Sequential(
            nn.GroupNorm(8, channels), nn.SiLU(), nn.Conv2d(channels, channels, 1, bias=False),
            nn.GroupNorm(8, channels), nn.SiLU(), nn.Conv2d(channels, channels, 1, bias=False),
        )

    def forward(self, x):
        return self.block(x) + x


class LearnedFeatureUnification(nn.Module):
    """Maps features with any number of channels to a fixed width (AnyUp): every input channel is convolved with
    `out_channels` shared basis filters, softmax over the basis, mean over the input channels."""

    def __init__(self, out_channels: int, kernel_size: int = 5):
        super().__init__()
        self.out_channels = out_channels
        self.kernel_size = kernel_size
        self.basis = nn.Parameter(torch.randn(out_channels, 1, kernel_size, kernel_size))

    def forward(self, features: torch.Tensor) -> torch.Tensor:
        b, c, h, w = features.shape
        k, p = self.kernel_size, self.kernel_size // 2
        x = F.conv2d(F.pad(features, (p, p, p, p), value=0), self.basis.repeat(c, 1, 1, 1), groups=c)
        ones = torch.ones(1, 1, h, w, dtype=x.dtype, device=x.device)
        denom = F.conv2d(F.pad(ones, (p, p, p, p), value=0), torch.ones(1, 1, k, k, dtype=x.dtype, device=x.device))
        x = (x / denom).view(b, self.out_channels, c, h, w)
        return F.softmax(x, dim=1).mean(dim=2)


class RoPE3D(nn.Module):
    """Axial 3D rotary position embedding for (B, heads, N, head_dim) queries and keys.

    The head_dim // 2 rotation planes are split over the x / y / z axes as evenly as possible; the planes of one axis
    use a geometric frequency ladder from `max_cycles` down to `max_cycles / theta` cycles per unit of normalised
    scene radius. Rotating queries and keys by their 3D positions makes their dot product depend on the 3D offset.
    """

    def __init__(self, head_dim: int, max_cycles: float = 2.0, theta: float = 100.0):
        super().__init__()
        if head_dim % 2:
            raise ValueError(f"head_dim must be even, got {head_dim}")
        self.head_dim = head_dim
        self.n_pairs = head_dim // 2
        base, rem = divmod(self.n_pairs, 3)
        axis_pairs = [base + (a < rem) for a in range(3)]
        axis, omega = [], []
        for a, n_a in enumerate(axis_pairs):
            axis += [a] * n_a
            ladder = theta ** torch.linspace(0.0, -1.0, n_a) if n_a > 1 else torch.ones(1)
            omega.append(2 * math.pi * max_cycles * ladder)
        self.register_buffer("axis", torch.tensor(axis, dtype=torch.long), persistent=False)
        self.omega = nn.Parameter(torch.cat(omega))

    def forward(self, x: torch.Tensor, coords: torch.Tensor) -> torch.Tensor:
        """x (B, H, N, head_dim), coords (B, N, 3) -> (B, H, N, head_dim)."""
        omega = self.omega.to(x.dtype)
        angle = coords.to(x.dtype)[..., self.axis] * omega                    # (B, N, P)
        cos, sin = angle.cos().unsqueeze(1), angle.sin().unsqueeze(1)          # (B, 1, N, P)
        x0, x1 = x.unflatten(-1, (self.n_pairs, 2)).unbind(-1)
        return torch.stack([x0 * cos - x1 * sin, x0 * sin + x1 * cos], dim=-1).flatten(-2)
