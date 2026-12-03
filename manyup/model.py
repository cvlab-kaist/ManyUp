"""ManyUp: joint, geometry-aware upsampling of low-resolution features from any frozen vision foundation model across
the views of a scene.

For every output pixel of every view, ManyUp
  1. takes the 3D point of that pixel from a pointmap of the scene (one shared frame for all views),
  2. retrieves the `top_k` low-resolution patches, from all views, whose 3D centroids lie nearest (3D k-NN, chosen
     once per patch of the query view),
  3. scores them with feature-agnostic queries / keys (AnyUp-style encoders) rotated by their 3D positions (3D RoPE)
     plus a 3D patch-extent bias (each patch is a Gaussian over its 3D points),
  4. returns the softmax-weighted average of the raw patch features, so the output stays in the input feature space.
"""
from __future__ import annotations

import math
from typing import List, Optional, Sequence, Union

import torch
import torch.nn as nn
import torch.nn.functional as F

from .geometry import normalize_scene, pairwise_distance, pool_cells, pool_centroids
from .layers import LearnedFeatureUnification, ResBlock, RoPE3D


class ManyUp(nn.Module):
    """Multi-view feature upsampler.

    Args:
        qk_dim, num_heads: width and heads of the query / key attention.
        top_k: number of low-resolution patches (from all views) each query attends to.
        rope_max_cycles, rope_theta: 3D RoPE frequency ladder (cycles per unit of normalised scene radius).
        normal_floor, inplane_floor: lower bounds (standard deviations, normalised scene units) on a patch Gaussian's
            smallest eigen-axis and on its two in-plane axes in the extent bias.
        encoder_chunk: run the per-image encoders over this many images at a time (memory only).
        max_attention_elements: memory budget of one attention chunk (elements of the logit tensor).
    """

    def __init__(self, qk_dim: int = 128, num_heads: int = 4, top_k: int = 2048, rope_max_cycles: float = 2.0,
                 rope_theta: float = 100.0, normal_floor: float = 0.01, inplane_floor: float = 0.001,
                 encoder_chunk: int = 8, max_attention_elements: int = 1 << 24):
        super().__init__()
        self.qk_dim, self.num_heads, self.top_k = qk_dim, num_heads, top_k
        self.head_dim = qk_dim // num_heads
        self.normal_floor_var, self.inplane_floor_var = normal_floor ** 2, inplane_floor ** 2
        self.encoder_chunk = encoder_chunk
        self.max_attention_elements = max_attention_elements

        def encoder(first):
            return nn.Sequential(first, ResBlock(qk_dim), ResBlock(qk_dim))

        def conv(cin, k):
            return nn.Conv2d(cin, qk_dim, k, padding=k // 2, padding_mode="reflect", bias=False)

        # feature-agnostic query / key encoders (AnyUp)
        self.image_encoder = encoder(conv(3, 1))                        # RGB -> per-pixel embedding
        self.query_encoder = encoder(conv(qk_dim, 1))
        self.key_encoder = encoder(conv(qk_dim, 1))
        self.feature_encoder = encoder(LearnedFeatureUnification(qk_dim, 5))   # any-width features -> qk_dim
        self.key_aggregation = encoder(conv(2 * qk_dim, 3))
        self.query_conv = nn.Conv2d(qk_dim, qk_dim, 3, padding=1, bias=False)
        # attention projections
        self.norm_q, self.norm_k = nn.RMSNorm(qk_dim), nn.RMSNorm(qk_dim)
        self.q_proj, self.k_proj = nn.Linear(qk_dim, qk_dim), nn.Linear(qk_dim, qk_dim)
        # geometry-aware terms
        self.rope3d = RoPE3D(self.head_dim, max_cycles=rope_max_cycles, theta=rope_theta)
        # extent bias per head: -1/2 log|S_k| - beta / 4 * d^T S_k^-1 d, the log-density of the key patch's Gaussian
        # (eigenvalues floored) at the query point, with a learned width beta per head
        self.extent_beta = nn.Parameter(torch.zeros(num_heads))

    # ------------------------------------------------------------------ encoders

    def _per_image(self, fn, *tensors):
        n, total = self.encoder_chunk, tensors[0].shape[0]
        if not n or total <= n:
            return fn(*tensors)
        parts = [fn(*(t[i:i + n] for t in tensors)) for i in range(0, total, n)]
        if isinstance(parts[0], tuple):
            return tuple(torch.cat(p, dim=0) for p in zip(*parts))
        return torch.cat(parts, dim=0)

    def _queries_keys(self, images, features, out_hw):
        """(N,3,H,W) images, (N,C,h,w) features -> queries (N,qk,Ho,Wo), keys (N,qk,h,w)."""
        lr_hw = features.shape[-2:]
        feat_key = self._per_image(lambda f: self.feature_encoder(F.normalize(f, dim=1)), features)

        def qk(img, fk):
            enc = self.image_encoder(img)
            q = self.query_conv(F.adaptive_avg_pool2d(self.query_encoder(enc), output_size=out_hw))
            k = F.adaptive_avg_pool2d(self.key_encoder(enc), output_size=lr_hw)
            return q, self.key_aggregation(torch.cat([k, fk], dim=1))

        return self._per_image(qk, images, feat_key)

    def _heads(self, x, norm, proj):
        """(N, M, qk) -> (N, H, M, head_dim)"""
        y = proj(norm(x))
        return y.view(*y.shape[:2], self.num_heads, self.head_dim).transpose(1, 2)

    # ------------------------------------------------------------------ forward

    def forward(self, images: torch.Tensor, features: torch.Tensor, points: torch.Tensor,
                weights: Optional[torch.Tensor] = None, output_size: Union[int, Sequence[int], None] = None,
                query_index: Optional[List[torch.Tensor]] = None, normalize_points: bool = True):
        """Upsample the features of all views of each scene jointly.

        Args:
            images: (B, S, 3, H, W) ImageNet-normalised RGB of the S views (or (S, 3, H, W) for one scene).
            features: (B, S, C, h, w) low-resolution features of those views from any frozen encoder.
            points: (B, S, 3, H', W') per-pixel 3D points of the views in one shared frame per scene (any scale;
                e.g. VGGT-Omega or ground-truth depth + poses), usually at the image resolution.
            weights: (B, S, H', W') per-pixel confidence (e.g. VGGT-Omega's depth confidence, or 1 / 0 for valid /
                invalid ground-truth depth). Default: all ones.
            output_size: output resolution (int or (Ho, Wo)), a multiple of (h, w). Default: the image resolution.
            query_index: optional list of B*S LongTensors with flat output-grid indices (y * Wo + x), one per view
                (view-major within a scene); only those pixels are computed and a list of (M, C) tensors is returned.
            normalize_points: centre and scale each scene's points to unit robust radius (as in training).

        Returns:
            (B, S, C, Ho, Wo) upsampled features (or (S, C, Ho, Wo)), or the list described under `query_index`.
        """
        single = images.dim() == 4
        if single:
            images, features, points = images[None], features[None], points[None]
            weights = None if weights is None else weights[None]
        if images.dim() != 5 or features.dim() != 5 or points.dim() != 5:
            raise ValueError("expected images (B,S,3,H,W), features (B,S,C,h,w) and points (B,S,3,H,W)")
        b, s = images.shape[:2]
        n = b * s
        lh, lw = features.shape[-2:]
        if output_size is None:
            out_hw = tuple(images.shape[-2:])
        else:
            out_hw = (output_size, output_size) if isinstance(output_size, int) else tuple(output_size)
        qh, qw = out_hw
        if qh % lh or qw % lw:
            raise ValueError(f"output size {out_hw} must be a multiple of the feature grid {(lh, lw)}")
        bh, bw = qh // lh, qw // lw
        cells, bq, channels = lh * lw, bh * bw, features.shape[2]

        q, k = self._queries_keys(images.flatten(0, 1), features.flatten(0, 1), out_hw)
        q = q.flatten(2).transpose(1, 2)                                     # (N, Ho*Wo, qk)
        k = k.flatten(2).transpose(1, 2)                                     # (N, cells, qk)
        values = features.flatten(0, 1).flatten(2).transpose(1, 2).reshape(n * cells, channels)

        geo = self._geometry(points, weights, normalize_points, out_hw, (lh, lw))
        sel = self._select(geo["key_xyz"], b, s, cells)                       # (N, cells, k) indices into all cells

        kc = self.rope3d(self._heads(k, self.norm_k, self.k_proj), geo["key_xyz"])   # (N, H, cells, hd)
        kc = kc.permute(1, 0, 2, 3).reshape(self.num_heads, n * cells, self.head_dim)
        qs = self.rope3d(self._heads(q, self.norm_q, self.q_proj), geo["query_xyz"])  # (N, H, Ho*Wo, hd)

        if query_index is not None:
            return self._forward_queries(qs, kc, values, geo, sel, query_index, (qh, qw), (lh, lw), single)

        # queries grouped by the low-resolution cell (block) they lie in: block-major order
        perm = torch.arange(qh * qw, device=q.device).view(lh, bh, lw, bw).permute(0, 2, 1, 3).reshape(-1)
        qs, qxyz = qs[:, :, perm], geo["query_xyz"][:, perm]
        k_sel = sel.shape[-1]
        per_chunk = max(1, min(self.max_attention_elements // max(1, bq * k_sel),
                               4 * self.max_attention_elements // max(1, k_sel * channels)))
        out = []
        for start in range(0, cells, per_chunk):
            end = min(start + per_chunk, cells)
            nb = end - start
            rows = slice(start * bq, end * bq)
            q_blk = qs[:, :, rows].reshape(n, self.num_heads, nb, bq, self.head_dim).transpose(1, 2)
            out.append(self._attend(q_blk.reshape(n * nb, self.num_heads, bq, self.head_dim),
                                    qxyz[:, rows].reshape(n * nb, bq, 3), sel[:, start:end].reshape(n * nb, k_sel),
                                    kc, values, geo).reshape(n, nb * bq, channels))
        out = torch.cat(out, dim=1)
        inv = torch.empty_like(perm)
        inv[perm] = torch.arange(qh * qw, device=q.device)
        out = out[:, inv].transpose(1, 2).reshape(b, s, channels, qh, qw)
        return out[0] if single else out

    # ------------------------------------------------------------------ geometry

    def _geometry(self, points, weights, normalize_points, out_hw, lr_hw):
        """Query centroids and key-cell Gaussians, plus the per-cell terms of the extent bias (fp32 / fp64)."""
        dev = points.device
        with torch.no_grad(), torch.autocast(device_type=dev.type, enabled=False):
            points = points.float()
            weights = (torch.ones_like(points[:, :, 0]) if weights is None else weights.float())
            if normalize_points:
                points, _ = normalize_scene(points, weights)
            pts, wts = points.flatten(0, 1), weights.flatten(0, 1)
            query_xyz = pool_centroids(pts, wts, out_hw)                     # (N, Ho*Wo, 3)
            key_xyz, lam, vecs = pool_cells(pts, wts, lr_hw)                  # (N, cells, 3), (.., 3), (.., 3, 3)
            n, cells = key_xyz.shape[:2]
            # -1/2 log|S| with every eigenvalue floored at the normal floor
            half_logdet = lam.double().clamp_min(self.normal_floor_var).log().sum(-1).float() * 0.5
            # squared offsets along each eigen-axis i, (u_i . (x - mu))^2 = f(x) . g_i, as 10-term quadratic forms
            mu = key_xyz.double()
            g = []
            for i in range(3):
                u = vecs[..., :, i].double()
                p = u[..., :, None] * u[..., None, :]                               # (N, cells, 3, 3)
                pmu = (p @ mu[..., None]).squeeze(-1)
                g.append(torch.stack([p[..., 0, 0], p[..., 1, 1], p[..., 2, 2],
                                      2 * p[..., 0, 1], 2 * p[..., 0, 2], 2 * p[..., 1, 2],
                                      -2 * pmu[..., 0], -2 * pmu[..., 1], -2 * pmu[..., 2],
                                      (mu * pmu).sum(-1)], -1))
            floors = torch.tensor([self.normal_floor_var, self.inplane_floor_var, self.inplane_floor_var],
                                  device=dev, dtype=torch.float32)
        return {"query_xyz": query_xyz, "key_xyz": key_xyz,
                "half_logdet": half_logdet.float().reshape(n * cells),
                "axis_lam": torch.maximum(lam.float(), floors).reshape(n * cells, 3),
                "axis_g": torch.stack(g, -2).reshape(n * cells, 3, 10)}

    @torch.no_grad()
    def _select(self, key_xyz, b, s, cells, budget: int = 1 << 27):
        """For every cell of every view, the `top_k` nearest cells of all views of its scene (own view first in the
        candidate order). Returns flat indices into the (B*S*cells) cell list, (B*S, cells, k)."""
        dev = key_xyz.device
        order = torch.tensor([[v] + [j for j in range(s) if j != v] for v in range(s)], device=dev)   # (S, S)
        rows = (torch.arange(b, device=dev)[:, None, None] * s + order[None]).reshape(b * s, s)     # views per row
        cand = (rows[:, :, None] * cells + torch.arange(cells, device=dev)).reshape(b * s, s * cells)
        cand_xyz = key_xyz.reshape(b * s * cells, 3)[cand]                                           # (N, S*cells, 3)
        k = min(self.top_k, s * cells)
        step = max(1, budget // max(1, b * s * s * cells))
        idx = []
        for i in range(0, cells, step):
            d = pairwise_distance(key_xyz[:, i:i + step], cand_xyz)
            idx.append(d.topk(k, dim=-1, largest=False).indices)
        return torch.gather(cand, 1, torch.cat(idx, 1).flatten(1)).view(b * s, cells, k)

    # ------------------------------------------------------------------ attention

    def _attend(self, q, qxyz, idx, kc, values, geo):
        """q (M, H, P, hd) rotated queries, qxyz (M, P, 3), idx (M, k) cells -> (M, P, C)."""
        m, heads, p, hd = q.shape
        k_sel = idx.shape[1]
        keys = kc[:, idx.reshape(-1)].view(heads, m, k_sel, hd).transpose(0, 1)          # (M, H, k, hd)
        logits = (q @ keys.transpose(-1, -2) * (1.0 / math.sqrt(hd))).float()             # (M, H, P, k)
        with torch.no_grad(), torch.autocast(device_type=q.device.type, enabled=False):
            x = qxyz.double()
            f = torch.stack([x[..., 0] ** 2, x[..., 1] ** 2, x[..., 2] ** 2, x[..., 0] * x[..., 1],
                             x[..., 0] * x[..., 2], x[..., 1] * x[..., 2], x[..., 0], x[..., 1], x[..., 2],
                             torch.ones_like(x[..., 0])], -1)                                  # (M, P, 10)
            g = geo["axis_g"][idx]                                                              # (M, k, 3, 10)
            axis_sq = [(f @ g[:, :, i].transpose(-1, -2)).clamp_min(0.0).float() for i in range(3)]   # (M, P, k)
        lam = geo["axis_lam"][idx]                                                              # (M, k, 3)
        logits = logits - geo["half_logdet"][idx][:, None, None, :]
        beta = self.extent_beta.float().clamp_min(0.0)[None, :, None]                          # (1, H, 1)
        for i in range(3):
            a = beta / (4.0 * lam[:, None, :, i])                                               # (M, H, k)
            logits = logits - a[:, :, None, :] * axis_sq[i][:, None]
        attn = logits.softmax(dim=-1).mean(dim=1)                                               # (M, P, k)
        v = values[idx.reshape(-1)].view(m, k_sel, -1)
        return attn.to(v.dtype) @ v

    def _forward_queries(self, qs, kc, values, geo, sel, query_index, out_hw, lr_hw, single, chunk: int = 256):
        n = qs.shape[0]
        if len(query_index) != n:
            raise ValueError(f"query_index needs one index tensor per view ({n}), got {len(query_index)}")
        (qh, qw), (lh, lw) = out_hw, lr_hw
        bh, bw = qh // lh, qw // lw
        out = []
        for r, flat in enumerate(query_index):
            flat = torch.as_tensor(flat, device=qs.device, dtype=torch.long).reshape(-1)
            res = []
            for c0 in range(0, flat.numel(), chunk):
                pix = flat[c0:c0 + chunk]
                block = (pix // qw // bh) * lw + (pix % qw) // bw
                q = qs[r][:, pix].transpose(0, 1)[:, :, None]                                     # (M, H, 1, hd)
                res.append(self._attend(q, geo["query_xyz"][r, pix][:, None], sel[r, block], kc, values, geo)[:, 0])
            out.append(torch.cat(res) if res else values.new_zeros(0, values.shape[-1]))
        return out
