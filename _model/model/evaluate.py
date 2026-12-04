"""Validació retrospectiva (rolling origin): per a cada any T, entrenament amb municipals < T i predicció de T."""
from __future__ import annotations
import numpy as np
import pandas as pd
from .models import FAMS

YEARS = [1995, 1999, 2003, 2007, 2011, 2015, 2019, 2023]


def dhondt(lists: dict, valid_pct_blank: float, seats: int, thr: float = 5.0) -> dict:
    """lists: id -> % sobre vàlids (vàlids = candidatures + blanc). Barrera del 5% sobre vàlids (LOREG art. 180)."""
    elig = {k: v for k, v in lists.items() if v >= thr and v > 0}
    q = sorted(((v / d, v, k) for k, v in elig.items() for d in range(1, seats + 1)), key=lambda x: (-x[0], -x[1], x[2]))
    out = {k: 0 for k in lists}
    for _, _, k in q[:seats]:
        out[k] += 1
    return out


def assemble(group: pd.DataFrame, pred: np.ndarray) -> dict:
    """Ajunta prediccions de famílies + llistes locals/altres (persistència) + blanc i normalitza a 100."""
    g0 = group.iloc[0]
    fam = {f: float(p) for f, p in zip(group.fam, pred)}
    others = list(g0.other_lists_prev or [])
    blank = float(g0.blank_prev) if np.isfinite(g0.blank_prev) else 1.0
    tot = sum(fam.values()) + sum(others)
    k = (100 - blank) / tot if tot > 0 else 1
    fam = {f: v * k for f, v in fam.items()}
    others = [v * k for v in others]
    return dict(fam=fam, others=others, blank=blank)


def seats_of(a: dict, n: int) -> dict:
    lists = dict(a['fam']) | {f'_o{i}': v for i, v in enumerate(a['others'])}
    s = dhondt(lists, a['blank'], n)
    out = {f: s[f] for f in a['fam']}
    out['REST'] = sum(v for k, v in s.items() if k.startswith('_o'))
    return out


def backtest(panel: pd.DataFrame, model_classes, years=YEARS) -> pd.DataFrame:
    rows = []
    P = panel[panel.fam.isin(FAMS)]
    for T in years:
        train = P[(P.year < T) & P.y.notna() & P.m_prev.notna()]
        test_all = P[(P.year == T) & (P.ran == True)]
        for M in model_classes:
            m = M().fit(train)
            for (mun, mid), grp in test_all.groupby(['mun', 'mid']):
                if grp.y.isna().any() or (grp.ran_prev & grp.m_prev.isna()).any():
                    continue  # coalicions mixtes: no comparable
                pred = m.predict(grp)
                a = assemble(grp, pred)
                n = int(grp.n_seats.iloc[0])
                s_pred = seats_of(a, n)
                for (_, r), p in zip(grp.iterrows(), pred):
                    rows.append(dict(model=m.name, year=T, mun=mun, fam=r.fam, y=r.y, yhat=a['fam'][r.fam],
                                     seats=r.seats, seats_hat=s_pred[r.fam], n_seats=n, entry=not r.ran_prev,
                                     valids=r.valids, others=a['others'], blank=a['blank'], actual_rest=None))
    df = pd.DataFrame(rows)
    df['err'] = df.yhat - df.y
    df['serr'] = df.seats_hat - df.seats
    return df


def summarize(bt: pd.DataFrame) -> pd.DataFrame:
    g = bt.groupby('model')
    out = pd.DataFrame({
        'MAE (pp)': g.err.apply(lambda e: e.abs().mean()),
        'RMSE (pp)': g.err.apply(lambda e: np.sqrt((e ** 2).mean())),
        'MAE partit gran (pp)': bt[bt.groupby(['model', 'year', 'mun']).y.transform('max') == bt.y].groupby('model').err.apply(lambda e: e.abs().mean()),
        'Error vots (mitjana abs.)': g.apply(lambda d: (d.err.abs() / 100 * d.valids).mean()),
        'Regidors mal assignats / ple': bt.groupby(['model', 'year', 'mun']).serr.apply(lambda s: s.abs().sum() / 2).groupby('model').mean(),
        'Encert regidors 1a força': bt[bt.groupby(['model', 'year', 'mun']).y.transform('max') == bt.y].groupby('model').serr.apply(lambda s: (s == 0).mean()),
        'n': g.size(),
    })
    return out.sort_values('MAE (pp)')
