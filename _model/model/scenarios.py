"""Escenaris CONDICIONALS (no són el model central): hipòtesis externes aplicades sobre la projecció del model seleccionat.
Cada escenari diu explícitament quin supòsit afegeix. La incertesa és la mateixa del model central."""
from __future__ import annotations
import numpy as np
import pandas as pd
from .evaluate import assemble, seats_of
from .uncertainty import simulate, error_blocks
from .project import target_rows


def _shift(fam: dict, to: str, pts: float, sources: list[str]) -> dict:
    f = dict(fam)
    src = [s for s in sources if f.get(s, 0) > 0]
    tot = sum(f[s] for s in src)
    t = min(pts, 0.5 * tot)
    for s in src:
        f[s] -= t * f[s] / tot
    f[to] = f.get(to, 0) + t
    return f


def run(model, P, bt, slug: str, scale: float, selected: str, n=5000, seed=20270528):
    t = target_rows(P, slug)
    n_seats = int(P[(P.mun == slug) & (P.year == 2023)].n_seats.iloc[0])
    blocks, pool = error_blocks(bt, selected)
    base = assemble(t, model.predict(t))
    sc = {'Central (model S2)': base['fam']}
    # (1) β propi del municipi per al PSC (estimat només amb la seva sèrie; no distingible estadísticament del comú)
    q = P[(P.mun == slug) & (P.fam == 'PSC') & P.year.between(1987, 2023) & (P.dgn.abs() > 0.01)]
    b_own = float((q.dgn * q.dy).sum() / (q.dgn ** 2).sum()) if len(q) else None
    if b_own is not None and 'PSC' in base['fam']:
        raw = model.predict(t)
        i = list(t.fam).index('PSC'); r = t.iloc[i]
        raw[i] = r.m_prev + b_own * r.dgn + model.w.get('PSC', model.w0)[1] * (r.dan if np.isfinite(r.dan) else 0)
        sc[f'Pendent propi del PSC al municipi (β={b_own:.2f})'] = assemble(t, raw)['fam']
    # (2) Hipòtesi de l'equip: efecte candidatura +2 punts per al PSC, presos d'ERC i Junts
    sc['Central + hipòtesi equip: efecte alcaldessa +2 (d\'ERC i Junts)'] = _shift(base['fam'], 'PSC', 2, ['ERC', 'JUN'])
    # (3) Hipòtesi de l'equip: 3 punts del vot ERC+Podem del 29N són espai Comuns (ja tractat com a bloc al central)
    out = []
    for name, fam in sc.items():
        ps, ss = simulate(fam, base['others'], base['blank'], n_seats, blocks, pool, n=n, seed=seed, scale=scale)
        pt = seats_of(dict(fam=fam, others=base['others'], blank=base['blank']), n_seats)
        out.append(dict(escenari=name, PSC_pct=round(fam.get('PSC', 0), 1), PSC_regidors=pt.get('PSC'),
                        PSC_p10=int(np.percentile(ss.PSC, 10)), PSC_p90=int(np.percentile(ss.PSC, 90)),
                        prob_majoria=round(float((ss.PSC >= n_seats // 2 + 1).mean()), 3),
                        repartiment=' · '.join(f'{k} {v}' for k, v in sorted(pt.items(), key=lambda x: -x[1]) if v)))
    return pd.DataFrame(out)
