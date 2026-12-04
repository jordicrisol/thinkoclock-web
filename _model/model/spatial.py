"""Diagnòstic espacial: I de Moran dels residus per unitat harmonitzada (contigüitat tipus reina)."""
from __future__ import annotations
import json, os
import numpy as np
from shapely.geometry import shape
from shapely.ops import unary_union
from .data import DOSSIERS


def unit_geoms(slug: str, U: dict, year=2024):
    gj = json.load(open(os.path.join(DOSSIERS, slug, 'geometries', f'seccions_{year}.geojson')))
    by = {}
    for ft in gj['features']:
        p = ft['properties']
        code = p.get('codi') or p.get('seccio') or p.get('code')
        if code is None:
            cusec = str(p.get('CUSEC') or p.get('cusec') or '')
            code = f"{cusec[5:7]}-{cusec[7:10]}" if len(cusec) >= 10 else None
        if code in U:
            by.setdefault(U[code], []).append(shape(ft['geometry']))
    return {u: unary_union(g) for u, g in by.items()}


def morans_i(values: dict, geoms: dict, n_perm=999, seed=1):
    keys = [k for k in values if k in geoms]
    x = np.array([values[k] for k in keys], float); z = x - x.mean()
    W = np.array([[1.0 if i != j and geoms[a].buffer(1e-6).intersects(geoms[b]) else 0.0 for j, b in enumerate(keys)] for i, a in enumerate(keys)])
    rs = W.sum(1, keepdims=True); W = np.divide(W, rs, out=np.zeros_like(W), where=rs > 0)
    I = lambda v: len(v) / W.sum() * (v @ W @ v) / (v @ v)
    obs = I(z)
    rng = np.random.default_rng(seed)
    perm = np.array([I(rng.permutation(z)) for _ in range(n_perm)])
    return dict(I=float(obs), p=float((1 + (perm >= obs).sum()) / (n_perm + 1)), n=len(keys), E=-1 / (len(keys) - 1))
