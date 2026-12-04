"""Anàlisi exploratòria: correlacions transversals vs longitudinals (municipi i secció), estabilitat del β per any,
heterogeneïtat entre municipis, autocorrelació espacial. Desa CSV a sortida/ i genera els gràfics."""
from __future__ import annotations
import os
import numpy as np
import pandas as pd
import warnings

warnings.filterwarnings('ignore')
from scipy.stats import spearmanr
from .panel import build
from .sections import panel as sec_panel, harmonized
from .spatial import unit_geoms, morans_i
from .data import municipalities
from . import figures

OUT = os.path.join(os.path.dirname(__file__), '..', 'sortida')
FAM = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'CS', 'VOX']


def main():
    P = build(include_target='M20271')
    q = P[(P.ran == True) & (P.ran_prev == True) & P.dy.notna() & P.fam.isin(FAM) & P.year.between(1987, 2023)]
    # 1. Nivell municipal
    rows = []
    for f, d in q.groupby('fam'):
        s = d[d.dgn.abs() > 0.01]
        wy = s.dy - s.groupby('mid').dy.transform('mean'); wg = s.dgn - s.groupby('mid').dgn.transform('mean')
        rows.append(dict(fam=f, n=len(d), n_senyal=len(s), transversal=np.corrcoef(d.y, d.g)[0, 1], persistencia=np.corrcoef(d.y, d.m_prev)[0, 1],
                         longitudinal=np.corrcoef(s.dy, s.dgn)[0, 1] if len(s) > 4 else np.nan,
                         longitudinal_spearman=spearmanr(s.dy, s.dgn)[0] if len(s) > 4 else np.nan,
                         dins_convocatoria=np.corrcoef(wy, wg)[0, 1] if len(s) > 4 else np.nan,
                         beta_sense_constant=float((s.dgn * s.dy).sum() / (s.dgn ** 2).sum()) if len(s) else np.nan))
    pd.DataFrame(rows).to_csv(os.path.join(OUT, 'eda_correlacions_municipi.csv'), index=False)
    # β per any (inestabilitat)
    s = q[q.dgn.abs() > 0.01]
    pd.DataFrame([dict(any=y, n=len(d), beta=float((d.dgn * d.dy).sum() / (d.dgn ** 2).sum()), corr=np.corrcoef(d.dgn, d.dy)[0, 1])
                  for y, d in s.groupby('year')]).to_csv(os.path.join(OUT, 'eda_beta_per_any.csv'), index=False)
    # heterogeneïtat entre municipis (τ per mètode de moments)
    het = []
    for (f, m), d in s.groupby(['fam', 'mun']):
        if len(d) >= 3:
            x, y = d.dgn.values, d.dy.values; b = (x * y).sum() / (x * x).sum(); r = y - b * x
            het.append(dict(fam=f, mun=m, n=len(d), beta=b, se=float(np.sqrt(r.var(ddof=1) / (x * x).sum()))))
    pd.DataFrame(het).to_csv(os.path.join(OUT, 'eda_beta_per_municipi.csv'), index=False)
    # 2. Nivell secció
    S = pd.concat([sec_panel(m) for m in municipalities()])
    S.to_csv(os.path.join(OUT, 'panel_seccions.csv'), index=False)
    S = S[(S.m_prev > 0) & (S.y > 0) & (S.g > 0) & S.y.notna() & S.fam.isin(FAM)]
    sr = []
    for (m, mid, f), d in S.groupby(['mun', 'mid', 'fam']):
        if len(d) >= 8 and d.y.std() > .5:
            sr.append(dict(mun=m, mid=mid, fam=f, n=len(d), transversal=np.corrcoef(d.y, d.g)[0, 1], persistencia=np.corrcoef(d.y, d.m_prev)[0, 1],
                           longitudinal=np.corrcoef(d.dy, d.dgn)[0, 1] if d.dgn.std() > 0 else np.nan))
    sr = pd.DataFrame(sr); sr.to_csv(os.path.join(OUT, 'eda_correlacions_seccio.csv'), index=False)
    med = sr.groupby('fam')[['transversal', 'persistencia', 'longitudinal']].median().reindex(FAM).reset_index()
    figures.correlacions(med.dropna())
    # 3. Autocorrelació espacial
    res = []
    for m in municipalities():
        H, U = harmonized(m)
        try:
            G = unit_geoms(m, U)
        except Exception:
            continue
        for (mid, f), d in S[(S.mun == m) & (S.year >= 2019)].groupby(['mid', 'fam']):
            if len(d) >= 8:
                res.append(dict(mun=m, mid=mid, fam=f) | morans_i(dict(zip(d.unit, d.dy - d.dy.mean())), G, n_perm=199))
    mo = pd.DataFrame(res); mo.to_csv(os.path.join(OUT, 'eda_moran.csv'), index=False)
    figures.espacial(mo)
    for fn in (figures.comparacio_models, figures.errors_per_any, figures.observat_estimat, figures.residus, figures.calibratge):
        fn()
    for m in municipalities():
        if os.path.exists(os.path.join(OUT, f'projeccio2027_{m}.json')):
            figures.projeccio(m)
        if os.path.exists(os.path.join(OUT, f'escenaris_context_{m}.csv')):
            figures.escala_context(m)


if __name__ == '__main__':
    main()
