"""Escenaris de CONTEXT · hipòtesis de l'equip aplicades sobre el model central, separades del model.

Cada hipòtesi és un desplaçament explícit de punts entre candidatures (o un canvi d'un coeficient), amb una
justificació i un estat (verificada / pendent de dades / supòsit). Es calculen:
  - l'efecte de cada hipòtesi aïllada sobre el central,
  - l'efecte acumulat en l'ordre de la llista,
  - els vots que li falten (o li sobren) al PSC per al regidor 12 i per al 13,
  - el % d'escenaris simulats amb majoria (mateixa incertesa empírica que el model central).
Les hipòtesis es defineixen a config/<slug>.json → "hipotesis_context" i es poden activar, desactivar o recalibrar
(p. ex. amb el baròmetre del GESOP, vegeu model/poll.py) sense tocar el codi.
"""
from __future__ import annotations
import json, os
import numpy as np
import pandas as pd
from .evaluate import assemble, seats_of
from .uncertainty import simulate, error_blocks
from .project import target_rows, CONFIG

NULL_RATE_DEFAULT = 0.013


def _shift(fam: dict, others: list, to: str, pts: float, sources: list[str]):
    """Mou `pts` punts cap a `to`, presos de `sources` en proporció al seu pes (màx. 60% de cada una)."""
    f = dict(fam)
    src = [s for s in sources if f.get(s, 0) > 0]
    tot = sum(f[s] for s in src)
    t = min(pts, 0.6 * tot) if tot else 0
    for s in src:
        f[s] -= t * f[s] / tot
    f[to] = f.get(to, 0) + t
    return f, others


def votes_to(fam, others, blank, n_seats, target, valid_votes, who='PSC'):
    """Vots (positiu = falten, negatiu = sobren) perquè `who` arribi a `target` regidors, prenent-los
    proporcionalment de totes les altres candidatures i llistes."""
    def seats_with(x):
        f = dict(fam); o = list(others)
        rest = sum(v for k, v in f.items() if k != who) + sum(o)
        k = (rest - x) / rest
        f = {kk: (v + x if kk == who else v * k) for kk, v in f.items()}
        o = [v * k for v in o]
        return seats_of(dict(fam=f, others=o, blank=blank), n_seats)[who]
    lo, hi = -25.0, 25.0
    if seats_with(hi) < target:
        return None
    for _ in range(50):
        md = (lo + hi) / 2
        if seats_with(md) >= target:
            hi = md
        else:
            lo = md
    return round(hi / 100 * valid_votes)


def apply(h: dict, model, t, fam, others):
    k = h['tipus']
    if k == 'beta_psc':
        raw = model.predict(t)
        i = list(t.fam).index('PSC'); r = t.iloc[i]
        raw[i] = r.m_prev + h['valor'] * r.dgn + model.w.get('PSC', model.w0)[1] * (r.dan if np.isfinite(r.dan) else 0)
        a = assemble(t, raw)
        # es conserven els altres moviments ja aplicats: només canvia el PSC i es renormalitza la resta
        d = a['fam']['PSC'] - fam['PSC']
        return _shift(fam, others, 'PSC', d, [f for f in fam if f != 'PSC'])
    if k == 'trasvas':
        src = [f for f in fam if f != h['cap_a']] if h['des_de'] == ['*'] else h['des_de']
        return _shift(fam, others, h['cap_a'], h['punts'], src)
    if k == 'nivell':  # porta una candidatura a un % objectiu, prenent/cedint vots de les fonts indicades
        cur = fam.get(h['candidatura'], 0)
        return _shift(fam, others, h['candidatura'], h['objectiu'] - cur, h['des_de'])
    if k == 'retirada':  # una candidatura perd `punts`: una fracció va a `cap_a` i la resta es reparteix (abstenció)
        f = dict(fam); o = list(others); c = h['candidatura']
        lost = min(h['punts'], 0.6 * f.get(c, 0))
        f[c] -= lost
        f[h['cap_a']] = f.get(h['cap_a'], 0) + h.get('fraccio', 0.5) * lost
        rest = lost * (1 - h.get('fraccio', 0.5))
        tot = sum(f.values()) + sum(o)
        f = {kk: v * (tot + rest) / tot for kk, v in f.items()}
        o = [v * (tot + rest) / tot for v in o]
        return f, o
    raise ValueError(k)


def run(model, P, bt, slug, scale, selected, turnout_pct, n=4000, seed=20270528):
    cfg = json.load(open(os.path.join(CONFIG, f'{slug}.json')))
    hyps = [h for h in cfg.get('hipotesis_context', []) if h.get('activa', True)]
    t = target_rows(P, slug)
    n_seats = int(P[(P.mun == slug) & (P.year == 2023)].n_seats.iloc[0])
    cens = float(P[(P.mun == slug) & (P.year == 2027)].cens.iloc[0])
    valid = cens * turnout_pct / 100 * (1 - NULL_RATE_DEFAULT)
    base = assemble(t, model.predict(t))
    blocks, pool = error_blocks(bt, selected)
    maj = n_seats // 2 + 1

    def row(name, fam, others, kind):
        s = seats_of(dict(fam=fam, others=others, blank=base['blank']), n_seats)
        _, ss = simulate(fam, others, base['blank'], n_seats, blocks, pool, n=n, seed=seed, scale=scale)
        return dict(pas=name, tipus=kind, PSC_pct=round(fam['PSC'], 2), PSC_vots=round(fam['PSC'] / 100 * valid),
                    PSC_regidors=s['PSC'], regidors_p10=int(np.percentile(ss.PSC, 10)), regidors_p90=int(np.percentile(ss.PSC, 90)),
                    prob_majoria=round(float((ss.PSC >= maj).mean()), 3),
                    vots_per_12=votes_to(fam, others, base['blank'], n_seats, 12, valid),
                    vots_per_13=votes_to(fam, others, base['blank'], n_seats, maj, valid),
                    repartiment=' · '.join(f'{k} {v}' for k, v in sorted(s.items(), key=lambda x: -x[1]) if v),
                    **{f'pct_{k}': round(v, 2) for k, v in fam.items()})

    out = [row('Model central (S2)', base['fam'], base['others'], 'model')]
    fam, others = dict(base['fam']), list(base['others'])
    for h in hyps:
        f1, o1 = apply(h, model, t, base['fam'], base['others'])
        iso = row(h['nom'], f1, o1, 'aïllada')
        fam, others = apply(h, model, t, fam, others)
        acc = row(h['nom'], fam, others, 'acumulada')
        iso['justificacio'] = acc['justificacio'] = h.get('justificacio', '')
        iso['estat'] = acc['estat'] = h.get('estat', '')
        out += [iso, acc]
    return pd.DataFrame(out), valid


def sensitivity(model, P, slug, turnout_pct, hyp_id='H4', values=(0, 1, 2, 3, 4, 5), ac_levels=(1.1, 3.0, 4.0, 4.9)):
    """Graella: punts de l'efecte candidatura × nivell d'Aliança, amb la resta d'hipòtesis actives.
    Retorna regidors del PSC i vots que falten per a la majoria."""
    cfg = json.load(open(os.path.join(CONFIG, f'{slug}.json')))
    hyps = [h for h in cfg.get('hipotesis_context', []) if h.get('activa', True)]
    t = target_rows(P, slug)
    n_seats = int(P[(P.mun == slug) & (P.year == 2023)].n_seats.iloc[0])
    cens = float(P[(P.mun == slug) & (P.year == 2027)].cens.iloc[0])
    valid = cens * turnout_pct / 100 * (1 - NULL_RATE_DEFAULT)
    base = assemble(t, model.predict(t))
    rows = []
    for ac in ac_levels:
        for v in values:
            fam, others = dict(base['fam']), list(base['others'])
            for h in hyps:
                h = dict(h)
                if h['id'] == hyp_id:
                    h['punts'] = v
                if h['tipus'] == 'nivell' and h['candidatura'] == 'AC':
                    h['objectiu'] = ac
                fam, others = apply(h, model, t, fam, others)
            s = seats_of(dict(fam=fam, others=others, blank=base['blank']), n_seats)
            rows.append(dict(aliança=ac, efecte_alcaldessa=v, PSC_pct=round(fam['PSC'], 1), PSC_regidors=s['PSC'],
                             vots_per_13=votes_to(fam, others, base['blank'], n_seats, n_seats // 2 + 1, valid)))
    return pd.DataFrame(rows)
