"""Geometry utilities: scene normalisation and pooling of per-pixel pointmaps onto query and key grids."""
from __future__ import annotations

import torch
import torch.nn.functional as F


def normalize_scene(points: torch.Tensor, weights: torch.Tensor, quantile: float = 0.9, eps: float = 1e-6):
    """Centre the points of each view tuple on their weighted centroid and scale them to unit robust radius
    (the `quantile` of the distances to the centre). One transform per tuple, shared by all of its views.

    points (B, S, 3, H, W), weights (B, S, H, W) -> normalised points (B, S, 3, H, W), (centre (B, 1, 3), scale (B,))
    """
    b, s, _, h, w = points.shape
    flat = points.permute(0, 1, 3, 4, 2).reshape(b, s * h * w, 3)
    wf = weights.reshape(b, s * h * w, 1)
    centre = (flat * wf).sum(1, keepdim=True) / wf.sum(1, keepdim=True).clamp_min(eps)
    centred = flat - centre
    scale = torch.quantile(centred.norm(dim=-1).float(), quantile, dim=1).clamp_min(eps)
    normed = centred / scale.to(centred.dtype).view(b, 1, 1)
    return normed.view(b, s, h, w, 3).permute(0, 1, 4, 2, 3), (centre, scale)


def pool_centroids(points: torch.Tensor, weights: torch.Tensor, out_hw) -> torch.Tensor:
    """Confidence-weighted centroid of every output cell: (N, 3, H, W), (N, H, W) -> (N, h*w, 3)."""
    wt = weights[:, None]
    num = F.adaptive_avg_pool2d(points * wt, out_hw)
    den = F.adaptive_avg_pool2d(wt, out_hw).clamp_min(1e-6)
    return (num / den).flatten(2).transpose(1, 2)


def pool_cells(points: torch.Tensor, weights: torch.Tensor, cell_hw):
    """3D Gaussian of every key cell (the pixels under one low-resolution token): weighted centroid and the eigen
    decomposition of the weighted covariance (two-pass, so a nearly flat cell keeps its tiny normal variance).

    points (N, 3, H, W), weights (N, H, W) -> centroid (N, cells, 3), eigenvalues (N, cells, 3) ascending and >= 0,
    eigenvectors (N, cells, 3, 3) as columns. Cells are row-major. A grid that does not divide the pointmap is
    reached by nearest resizing to the next multiple first.
    """
    n, _, h, w = points.shape
    lh, lw = cell_hw
    if h % lh or w % lw:
        h, w = lh * -(-h // lh), lw * -(-w // lw)
        points = F.interpolate(points.float(), size=(h, w), mode="nearest")
        weights = F.interpolate(weights[:, None].float(), size=(h, w), mode="nearest")[:, 0]
    ph, pw = h // lh, w // lw
    x = points.float().reshape(n, 3, lh, ph, lw, pw).permute(0, 2, 4, 3, 5, 1).reshape(-1, ph * pw, 3)
    wt = weights.float().reshape(n, lh, ph, lw, pw).permute(0, 1, 3, 2, 4).reshape(-1, ph * pw)
    wt = wt.clamp_min(0.0) + 1e-12
    wsum = wt.sum(1)
    mu = (x * wt[..., None]).sum(1) / wsum[:, None]
    xc = x - mu[:, None]
    cov = torch.einsum("np,npi,npj->nij", wt, xc, xc) / wsum[:, None, None]
    # symmetric matrix from its upper triangle, decomposed in chunks (batched eigh limits on some backends)
    c = cov
    m = torch.stack([torch.stack([c[:, 0, 0], c[:, 0, 1], c[:, 0, 2]], -1),
                     torch.stack([c[:, 0, 1], c[:, 1, 1], c[:, 1, 2]], -1),
                     torch.stack([c[:, 0, 2], c[:, 1, 2], c[:, 2, 2]], -1)], -2)
    parts = [torch.linalg.eigh(chunk) for chunk in m.split(16384)]
    lam = torch.cat([p[0] for p in parts]).clamp_min(0.0)
    vecs = torch.cat([p[1] for p in parts])
    return mu.view(n, lh * lw, 3), lam.view(n, lh * lw, 3), vecs.view(n, lh * lw, 3, 3)


def pairwise_distance(a: torch.Tensor, b: torch.Tensor) -> torch.Tensor:
    """(N, P, 3), (N, Q, 3) -> (N, P, Q) Euclidean distances in fp32."""
    a, b = a.float(), b.float()
    d2 = a.square().sum(-1)[:, :, None] + b.square().sum(-1)[:, None, :] - 2.0 * a @ b.transpose(-1, -2)
    return (d2.clamp_min(0.0) + 1e-12).sqrt()
