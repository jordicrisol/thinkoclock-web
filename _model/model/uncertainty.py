"""Incertesa empírica: bootstrap per blocs dels errors fora de mostra.

Un bloc = el vector d'errors de TOTES les famílies d'un municipi en una municipal (backtest). Remostrejar blocs sencers
conserva la correlació entre partits (quan un puja, un altre baixa) i la magnitud real dels errors.
Els errors s'estandarditzen amb l'escala binomial z = (y − ŷ) / √(ŷ·(100 − ŷ)): així un error observat en una força
del 5% no s'aplica tal qual a una del 35%, i viceversa. Les candidatures noves (primera vegada) tenen errors molt
més grans i no entren al conjunt d'errors de les que repeteixen.
Després de pertorbar es renormalitza i s'aplica D'Hondt a cada simulació.
No hi ha cap marge d'error arbitrari: tot surt dels errors observats del mateix model en eleccions passades, amb un
únic factor d'escala calibrat perquè els intervals del 80% cobreixin el 80% dels resultats reals (run.calibrate_scale).
"""
from __future__ import annotations
import numpy as np
import pandas as pd
from .evaluate import dhondt


def _z(y, yhat):
    return (y - yhat) / np.sqrt(np.clip(yhat, 0.5, 99.5) * (100 - np.clip(yhat, 0.5, 99.5)))


def error_blocks(bt: pd.DataFrame, model: str, before: int | None = None) -> tuple[list[dict], dict]:
    d = bt[(bt.model == model) & (~bt.entry.astype(bool))]
    if before is not None:
        d = d[d.year < before]
    d = d.assign(zerr=_z(d.y, d.yhat))
    # Centrat per família: la projecció central és la del model; la simulació només hi afegeix dispersió.
    # (El biaix mitjà per família no millora la predicció fora de mostra: vegeu el model S3 a la matriu.)
    d['zerr'] = d['zerr'] - d.groupby('fam')['zerr'].transform('mean')
    blocks = [dict(zip(g['fam'], g['zerr'])) for _, g in d.groupby(['mun', 'year'])]
    pool = {f: g['zerr'].values for f, g in d.groupby('fam')}
    pool['_'] = d['zerr'].values
    return blocks, pool


def simulate(point: dict, others: list, blank: float, n_seats: int, blocks, pool, n=4000, seed=20270528, scale=1.0):
    """point: família → % previst (normalitzat). others: llistes locals/altres (%). Retorna (percentatges, regidors)."""
    rng = np.random.default_rng(seed)
    fams = list(point)
    sd = {f: np.sqrt(np.clip(point[f], .5, 99.5) * (100 - np.clip(point[f], .5, 99.5))) for f in fams}
    sdo = [np.sqrt(np.clip(x, .5, 99.5) * (100 - np.clip(x, .5, 99.5))) for x in others]
    out_s, out_p = [], []
    for _ in range(n):
        b = blocks[rng.integers(len(blocks))]
        # famílies amb poc historial d'errors (p. ex. Vox: només 2023) → conjunt global d'errors estandarditzats
        e = {f: (b[f] if f in b else rng.choice(pool[f] if len(pool.get(f, ())) >= 15 else pool['_'])) for f in fams}
        eo = [rng.choice(pool['_']) for _ in others]
        v = {f: max(0.05, point[f] + scale * e[f] * sd[f]) for f in fams}
        o = [max(0.0, x + scale * z * s) for x, z, s in zip(others, eo, sdo)]
        k = (100 - blank) / (sum(v.values()) + sum(o))
        v = {f: x * k for f, x in v.items()}; o = [x * k for x in o]
        s = dhondt(v | {f'_o{i}': x for i, x in enumerate(o)}, blank, n_seats)
        out_p.append(v | {'REST': sum(o)})
        out_s.append({f: s[f] for f in fams} | {'REST': sum(s[f'_o{i}'] for i in range(len(o)))})
    return pd.DataFrame(out_p), pd.DataFrame(out_s)
