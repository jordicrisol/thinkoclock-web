"""Panel municipi × convocatòria municipal amb predictors disponibles ABANS de cada municipal (sense leakage)."""
from __future__ import annotations
import math
import pandas as pd
from .data import load, municipalities, shares, turnout, tkey
from .families import FAMILIES

NAN = float('nan')


def _last(els: dict, tipus: str, before: float):
    c = [e for e in els.values() if e['tipus'] == tipus and e['t'] < before - 1e-9]
    return max(c, key=lambda e: e['t']) if c else None


def _nearest(els: dict, tipus: str, around: float, before: float):
    """Convocatòria del tipus més propera a `around` (abans o després), però sempre anterior a `before`."""
    c = [e for e in els.values() if e['tipus'] == tipus and e['t'] < before - 1e-9]
    return min(c, key=lambda e: (abs(e['t'] - around), -e['t'])) if c else None


def _interp(els: dict, tipus: str, at: float, before: float):
    """Vot general interpolat linealment a la data `at` amb convocatòries anteriors a `before` → [(pes, elecció)]."""
    c = sorted([e for e in els.values() if e['tipus'] == tipus and e['t'] < before - 1e-9], key=lambda e: e['t'])
    if not c:
        return None
    lo = [e for e in c if e['t'] <= at]
    hi = [e for e in c if e['t'] > at]
    if lo and hi:
        a, b = lo[-1], hi[0]
        w = (at - a['t']) / (b['t'] - a['t'])
        return [(1 - w, a), (w, b)]
    return [(1.0, (lo or hi)[-1 if lo else 0])]


def build(slugs=None, first_year=1983, include_target=None) -> pd.DataFrame:
    """Una fila per (municipi, municipal objectiu, família). include_target='M20271' afegeix la fila de 2027 sense y."""
    rows = []
    for slug in slugs or municipalities():
        mun = load(slug)
        els = mun['eleccions']
        mids = sorted([k for k in els if k[0] == 'M' and int(k[1:5]) >= first_year], key=tkey)
        if include_target:
            mids.append(include_target)
        for mid in mids:
            t = tkey(mid)
            cur = els.get(mid)
            mp = _last(els, 'M', t)
            if mp is None:
                continue
            g, a, eu = _last(els, 'G', t), _last(els, 'A', t), _last(els, 'E', t)
            # generals / autonòmiques vigents en el moment de la municipal anterior (per mesurar canvis)
            gp, ap = _last(els, 'G', mp['t']), _last(els, 'A', mp['t'])
            gn, an = _nearest(els, 'G', mp['t'], t), _nearest(els, 'A', mp['t'], t)
            gi = _interp(els, 'G', mp['t'], t)
            S = {k: (shares(v) if v else None) for k, v in dict(cur=cur, mp=mp, g=g, a=a, eu=eu, gp=gp, ap=ap, gn=gn, an=an).items()}
            for f in FAMILIES + ['LOC']:
                def s(k):
                    return S[k][f] if S[k] else NAN
                gis = (sum(w * shares(e)[f] for w, e in gi) if gi else NAN)
                rows.append(dict(gi=gis,
                    mun=slug, mid=mid, year=int(mid[1:5]), fam=f,
                    y=s('cur'), m_prev=s('mp'), g=s('g'), gp=s('gp'), gn=s('gn'), a=s('a'), ap=s('ap'), an=s('an'), eu=s('eu'),
                    gn_id=gn['id'] if gn else None, inc=(max(mp['seats'], key=mp['seats'].get) == f) if mp['seats'] else False,
                    g_id=g['id'] if g else None, gp_id=gp['id'] if gp else None, a_id=a['id'] if a else None,
                    turn=turnout(cur) if cur else NAN, turn_prev=turnout(mp), turn_g=turnout(g) if g else NAN,
                    turn_gp=turnout(gp) if gp else NAN, turn_a=turnout(a) if a else NAN,
                    cens=cur['cens'] if cur else (g['cens'] if g else NAN), cens_prev=mp['cens'],
                    valids=cur['valids'] if cur else NAN,
                    seats=(cur['seats'].get(f, 0) if cur else NAN), n_seats=(cur['n_seats'] if cur else NAN),
                    ran=(cur['fam'].get(f, 0) > 0) if cur else NAN, ran_prev=mp['fam'].get(f, 0) > 0,
                    blank_prev=S['mp']['BLANK'], oth_prev=S['mp']['OTH'] + S['mp']['LOC'], other_lists_prev=mp['other_lists'],
                    other_lists=cur['other_lists'] if cur else None, blank=S['cur']['BLANK'] if cur else NAN,
                ))
    df = pd.DataFrame(rows)
    df['dy'] = df.y - df.m_prev
    df['dg'] = df.g - df.gp
    df['dgn'] = df.g - df.gn
    df['dgi'] = df.g - df.gi
    df['dan'] = df.a - df.an
    df['da'] = df.a - df.ap
    return df
