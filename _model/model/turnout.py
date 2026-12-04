"""Model de participació municipal (independent del de vot), amb validació retrospectiva.

Candidats:
  T0  persistència: participació de la municipal anterior
  T1  persistència + κ·(participació de la darrera general − la de la general més propera a la municipal anterior)
  T2  mitjana municipal històrica del municipi (fins a la municipal anterior)
  T3  diferència estable municipal−general: darrera general × ràtio mitjana municipal/general del municipi
"""
from __future__ import annotations
import numpy as np
import pandas as pd
from .data import load, turnout, tkey, municipalities


def table() -> pd.DataFrame:
    rows = []
    for m in municipalities():
        els = load(m)['eleccions']
        mids = sorted([k for k in els if k[0] == 'M' and int(k[1:5]) >= 1983], key=tkey) + ['M20271']
        for mid in mids:
            t = tkey(mid)
            prevM = [e for e in els.values() if e['tipus'] == 'M' and e['t'] < t - 1e-9]
            G = [e for e in els.values() if e['tipus'] == 'G' and e['t'] < t - 1e-9]
            if not prevM or not G:
                continue
            mp = max(prevM, key=lambda e: e['t']); g = max(G, key=lambda e: e['t'])
            gn = min(G, key=lambda e: (abs(e['t'] - mp['t']), -e['t']))
            pairs = []
            for pm in prevM:
                gg = [e for e in G if e['t'] < pm['t'] + 1.5]
                if gg:
                    gx = min(gg, key=lambda e: abs(e['t'] - pm['t']))
                    pairs.append(turnout(pm) / turnout(gx))
            cur = els.get(mid)
            rows.append(dict(mun=m, mid=mid, year=int(mid[1:5]), y=turnout(cur) if cur else np.nan,
                             prev=turnout(mp), hmean=np.mean([turnout(e) for e in prevM]),
                             g=turnout(g), gn=turnout(gn), ratio=np.mean(pairs) if pairs else np.nan,
                             cens=(cur or g)['cens']))
    return pd.DataFrame(rows)


def backtest(T: pd.DataFrame, years=(1995, 1999, 2003, 2007, 2011, 2015, 2019, 2023)) -> pd.DataFrame:
    out = []
    for y in years:
        tr = T[(T.year < y) & T.y.notna()]
        k = float(((tr.g - tr.gn) * (tr.y - tr.prev)).sum() / max(((tr.g - tr.gn) ** 2).sum(), 1e-9))
        for _, r in T[T.year == y].iterrows():
            p = dict(T0=r.prev, T1=r.prev + k * (r.g - r.gn), T2=r.hmean, T3=r.g * r.ratio)
            for name, v in p.items():
                out.append(dict(model=name, year=y, mun=r.mun, y=r.y, yhat=v, k=k))
    d = pd.DataFrame(out)
    d['err'] = d.yhat - d.y
    return d
