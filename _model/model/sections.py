"""Panel per secció censal harmonitzada (unitats territorials estables).

Harmonització: dues convocatòries consecutives comparteixen una secció si el codi existeix a totes dues i el cens
varia menys d'un 12%. Les seccions que no compleixen això (noves, partides o redibuixades) s'agrupen amb totes les
altres seccions inestables del MATEIX districte que hi estan connectades (unió transitiva al llarg del període).
No s'assigna cap vot per superfície: només s'agreguen seccions senceres. La incertesa d'harmonització és zero dins
de cada unitat, però les unitats agregades són més grans (es perd detall territorial).
"""
from __future__ import annotations
import json, os
from collections import defaultdict
import numpy as np
import pandas as pd
from .data import DOSSIERS, tkey, ROOT
from .families import family, FAMILIES

TOL = 0.12


def _load(slug: str) -> dict:
    s = json.load(open(os.path.join(DOSSIERS, slug, 'seccions.json')))
    out = {}
    for eid, secs in s.items():
        if eid[0] not in 'MGAE' or int(eid[1:5]) < 2007:
            continue
        out[eid] = {}
        for code, d in secs.items():
            fam = defaultdict(int)
            for sig, v in d['vots'].items():
                fam[family(sig, eid[0] == 'M')] += v
            out[eid][code] = dict(cens=d['cens'], votants=d['votants'], blancs=d.get('blancs') or 0, fam=dict(fam))
    # 29N per secció (de moment només disponible a Viladecans, des del simulador)
    p = os.path.join(ROOT, f'_{slug}2027', 'src', 'data', 'sections-2026.json')
    if os.path.exists(p):
        g = json.load(open(p))['G2026']
        out['G20261'] = {c: dict(cens=d['census'], votants=d['voters'], blancs=d['blank'],
                                 fam={k: v for k, v in d['votes'].items()}) for c, d in g.items()}
    return out


def units(data: dict) -> dict:
    """Retorna codi → unitat harmonitzada (nom = codis units amb '+')."""
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x

    def union(a, b):
        parent[find(a)] = find(b)

    eids = sorted(data, key=tkey)
    for e in eids:
        for c in data[e]:
            find(c)
    for a, b in zip(eids, eids[1:]):
        A, B = data[a], data[b]
        bad = set()
        for c in set(A) | set(B):
            if c not in A or c not in B or abs(B[c]['cens'] / max(A[c]['cens'], 1) - 1) > TOL:
                bad.add(c)
        by_d = defaultdict(list)
        for c in bad:
            by_d[c[:2]].append(c)
        for d, cs in by_d.items():
            for c in cs[1:]:
                union(cs[0], c)
    cfg = os.path.join(os.path.dirname(__file__), '..', 'config', f'{_SLUG[0]}.json')
    if os.path.exists(cfg):
        for grp in json.load(open(cfg)).get('unions_seccions', []):
            for c in grp[1:]:
                if c in parent and grp[0] in parent:
                    union(grp[0], c)
    groups = defaultdict(list)
    for c in parent:
        groups[find(c)].append(c)
    return {c: '+'.join(sorted(g)) for g in groups.values() for c in g}


_SLUG = ['']


def harmonized(slug: str) -> tuple[dict, dict]:
    _SLUG[0] = slug
    data = _load(slug)
    U = units(data)
    H = {}
    for e, secs in data.items():
        agg = defaultdict(lambda: dict(cens=0, votants=0, blancs=0, fam=defaultdict(int)))
        for c, d in secs.items():
            u = agg[U[c]]
            u['cens'] += d['cens']; u['votants'] += d['votants']; u['blancs'] += d['blancs']
            for f, v in d['fam'].items():
                u['fam'][f] += v
        H[e] = dict(agg)
    return H, U


def shares(u: dict) -> dict:
    valid = sum(u['fam'].values()) + u['blancs']
    r = {f: 100 * u['fam'].get(f, 0) / valid if valid else np.nan for f in FAMILIES}
    r['_valid'] = valid; r['_turn'] = 100 * u['votants'] / u['cens'] if u['cens'] else np.nan; r['_cens'] = u['cens']
    return r


def panel(slug: str) -> pd.DataFrame:
    H, _ = harmonized(slug)
    eids = sorted(H, key=tkey)
    mids = [e for e in eids if e[0] == 'M']
    rows = []
    for mid in mids + (['M20271'] if 'G20261' in H else []):
        t = tkey(mid)
        prev = [e for e in mids if tkey(e) < t]
        if not prev:
            continue
        mp = prev[-1]
        G = [e for e in eids if e[0] == 'G' and tkey(e) < t]
        if not G:
            continue
        g = G[-1]
        gn = min(G, key=lambda e: (abs(tkey(e) - tkey(mp)), -tkey(e)))
        for u in H[mp]:
            if mid in H and u not in H[mid]:
                continue
            S = {k: shares(H[e][u]) if u in H.get(e, {}) else None for k, e in dict(cur=mid, mp=mp, g=g, gn=gn).items()}
            if any(S[k] is None for k in ('mp', 'g', 'gn')):
                continue
            for f in FAMILIES:
                rows.append(dict(mun=slug, mid=mid, year=int(mid[1:5]), unit=u, fam=f,
                                 y=S['cur'][f] if S['cur'] else np.nan, m_prev=S['mp'][f], g=S['g'][f], gn=S['gn'][f],
                                 valid=S['cur']['_valid'] if S['cur'] else np.nan, valid_prev=S['mp']['_valid'],
                                 turn=S['cur']['_turn'] if S['cur'] else np.nan, cens=S['g']['_cens'],
                                 g_id=g, gn_id=gn))
    d = pd.DataFrame(rows)
    d['dy'] = d.y - d.m_prev
    d['dgn'] = d.g - d.gn
    return d
