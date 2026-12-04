"""Execució completa i reproduïble: panel → exploratori → backtests → selecció → participació → projecció 2027.

    cd _model && python -m model.run            # tots els municipis del dossier
Sortides a _model/sortida/. Llavors fixes: resultats idèntics a cada execució.
"""
from __future__ import annotations
import json, os, sys
import numpy as np
import pandas as pd
import warnings

warnings.filterwarnings('ignore')
from .panel import build
from .models import battery_full, FAMS, S2_Swing, A_Persistencia, G_SimuladorActual, F2_Composicional, S_Swing
from .evaluate import backtest, summarize, assemble, seats_of, YEARS
from .uncertainty import error_blocks, simulate
from .project import target_rows, oferta
from . import turnout as TO
from .data import municipalities, load, shares

OUT = os.path.join(os.path.dirname(__file__), '..', 'sortida')
SELECTED = 'S2 · Swing generals + autonòmiques'
SEED = 20270528
N_SIM = 5000


def calibrate_scale(bt: pd.DataFrame, model: str, target=0.80, grid=(0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.6), years=YEARS):
    """Factor d'escala dels errors perquè els intervals del 80% cobreixin el 80% dels resultats reals de les forces
    grans (≥10%) a la validació retrospectiva. Cada any s'avalua amb els errors de tots els ALTRES anys
    (leave-one-year-out), que és com s'usarà a la projecció final (conjunt complet d'errors)."""
    res = []
    for c in grid:
        hits = []
        for T in years:
            blocks, pool = error_blocks(bt[bt.year != T], model)  # deixant fora l'any avaluat (leave-one-year-out)
            for mun, g in bt[(bt.model == model) & (bt.year == T)].groupby('mun'):
                r0 = g.iloc[0]
                ps, ss = simulate(dict(zip(g.fam, g.yhat)), r0.others, r0.blank, int(r0.n_seats), blocks, pool, n=400, seed=T, scale=c)
                for _, r in g[g.y >= 10].iterrows():
                    lo, hi = ps[r.fam].quantile([.1, .9]); slo, shi = ss[r.fam].quantile([.1, .9])
                    hits.append((lo <= r.y <= hi, slo <= r.seats <= shi))
        h = np.array(hits)
        res.append(dict(scale=c, cobertura_vot=h[:, 0].mean(), cobertura_regidors=h[:, 1].mean()))
    df = pd.DataFrame(res)
    best = df.iloc[(df.cobertura_vot - target).abs().argmin()]
    return float(best.scale), df


def main(slugs=None):
    os.makedirs(OUT, exist_ok=True)
    P = build(include_target='M20271')
    P.drop(columns=['other_lists_prev', 'other_lists']).to_csv(os.path.join(OUT, 'panel_municipal.csv'), index=False)

    # 1. Validació retrospectiva de tota la bateria
    bt = backtest(P, battery_full())
    bt.drop(columns=['others']).to_csv(os.path.join(OUT, 'backtest_detall.csv'), index=False)
    mat = summarize(bt)
    a = bt.assign(ae=bt.err.abs()).pivot_table(index='year', columns='model', values='ae')
    base = a['A · Persistència']
    mat['Millora vs persistència (pp)'] = [float((base - a[m]).mean()) for m in mat.index]
    mat['Anys que millora (de 8)'] = [(base - a[m] > 0).sum() for m in mat.index]
    mat.to_csv(os.path.join(OUT, 'matriu_models.csv'))
    a.to_csv(os.path.join(OUT, 'error_per_any.csv'))

    # 2. Calibratge de la incertesa del model seleccionat
    scale, cal = calibrate_scale(bt, SELECTED)
    cal.to_csv(os.path.join(OUT, 'calibratge_incertesa.csv'), index=False)

    # 3. Participació
    T = TO.table(); tb = TO.backtest(T)
    tb.to_csv(os.path.join(OUT, 'participacio_backtest.csv'), index=False)
    tr = T[T.y.notna()]
    kappa = float(((tr.g - tr.gn) * (tr.y - tr.prev)).sum() / ((tr.g - tr.gn) ** 2).sum())
    t_err = tb[tb.model == 'T1'].err.values

    # 4. Projecció 2027
    train = P[P.fam.isin(FAMS) & (P.year <= 2023)]
    model = S2_Swing().fit(train)
    alt = {'A · Persistència': A_Persistencia().fit(train), 'G · Simulador actual (β fixes)': G_SimuladorActual().fit(train),
           'F2 · Composicional generals + autonòmiques': F2_Composicional().fit(train), 'S · Swing estimat (dgn)': S_Swing('dgn').fit(train)}
    blocks, pool = error_blocks(bt, SELECTED)
    rng = np.random.default_rng(SEED)
    resum = {}
    # Projecció 2027 només on hi ha el recompte del 29N (dades29n/); la resta de municipis només entrenen el model
    slugs = slugs or [m for m in municipalities() if 'G20261' in load(m)['eleccions']]
    for slug in slugs:
        t = target_rows(P, slug)
        n_seats = int(P[(P.mun == slug) & (P.year == 2023)].n_seats.iloc[0])
        pt = assemble(t, model.predict(t)); pt_seats = seats_of(pt, n_seats)
        ps, ss = simulate(pt['fam'], pt['others'], pt['blank'], n_seats, blocks, pool, n=N_SIM, seed=SEED, scale=scale)
        tt = T[(T.mun == slug) & (T.mid == 'M20271')].iloc[0]
        turn_c = float(tt.prev + kappa * (tt.g - tt.gn))
        turn_s = np.clip(turn_c + rng.choice(t_err, N_SIM) * -1, 20, 95)
        cens = float(tt.cens)
        mun = load(slug)
        m23 = mun['eleccions']['M20231']
        null_rate = m23['nuls'] / m23['votants']
        valid_s = cens * turn_s / 100 * (1 - null_rate)
        fams = list(pt['fam'])
        majority = n_seats // 2 + 1
        out = dict(
            municipi=mun['nom'], slug=slug, model=SELECTED, versio_motor='2.0', escala_incertesa=scale,
            regidors=n_seats, majoria=majority, cens_referencia=int(cens),
            oferta2027=oferta(slug, P),
            participacio=dict(central=round(turn_c, 1), p10=round(float(np.percentile(turn_s, 10)), 1), p90=round(float(np.percentile(turn_s, 90)), 1),
                              model='T1: participació municipal anterior + κ·(canvi de participació a les generals)', kappa=round(kappa, 3)),
            candidatures={}, altres_llistes=dict(pct=round(sum(pt['others']), 2), regidors_central=pt_seats['REST']),
            blanc_pct=round(pt['blank'], 2),
            alternatives={k: {f: round(v, 2) for f, v in assemble(t, m.predict(t))['fam'].items()} for k, m in alt.items()},
            entrades=t[['fam', 'm_prev', 'g', 'gn', 'dgn', 'a', 'an', 'dan']].round(3).to_dict('records'),
        )
        for f in fams:
            sv = ps[f].values; se = ss[f].values
            hist = pd.Series(se).value_counts(normalize=True).sort_index()
            out['candidatures'][f] = dict(
                pct=round(pt['fam'][f], 2), pct_p10=round(float(np.percentile(sv, 10)), 2), pct_p90=round(float(np.percentile(sv, 90)), 2),
                vots=int(round(pt['fam'][f] / 100 * float(np.median(valid_s)))),
                vots_p10=int(np.percentile(sv / 100 * valid_s, 10)), vots_p90=int(np.percentile(sv / 100 * valid_s, 90)),
                regidors=int(pt_seats[f]), regidors_mediana=int(np.median(se)),
                regidors_p10=int(np.percentile(se, 10)), regidors_p90=int(np.percentile(se, 90)),
                prob_majoria=round(float((se >= majority).mean()), 3), prob_primera_forca=round(float((ps[fams].idxmax(axis=1) == f).mean()), 3),
                distribucio_regidors={int(k): round(float(v), 4) for k, v in hist.items()})
        resum[slug] = out
        json.dump(out, open(os.path.join(OUT, f'projeccio2027_{slug}.json'), 'w'), ensure_ascii=False, indent=1)
    # Paràmetres del motor per als simuladors (TypeScript): tot el necessari per reproduir la projecció i la simulació
    json.dump(dict(
        versio='2.0', model=SELECTED, entrenament='municipals 1983–2023, 8 municipis', llavor=SEED,
        coeficients={f: dict(beta_generals=round(float(w[0]), 4), beta_autonomiques=round(float(w[1]), 4)) for f, w in model.w.items()},
        coeficients_comuns=dict(beta_generals=round(float(model.w0[0]), 4), beta_autonomiques=round(float(model.w0[1]), 4)),
        ratio_entrada={f: round(float(v), 4) for f, v in model.entry.items()}, ratio_entrada_comuna=round(model.entry_glob, 4),
        escala_errors=scale, blocs_errors=[{f: round(float(v), 4) for f, v in b.items()} for b in blocks],
        errors_per_familia={f: [round(float(x), 4) for x in v] for f, v in pool.items()},
        participacio=dict(kappa=round(kappa, 4), residus=[round(float(x), 3) for x in t_err]),
    ), open(os.path.join(OUT, 'motor_parametres.json'), 'w'), ensure_ascii=False)
    from . import scenarios
    for slug in slugs:
        scenarios.run(model, P, bt, slug, scale, SELECTED).to_csv(os.path.join(OUT, f'escenaris_condicionals_{slug}.csv'), index=False)
    # Hipòtesis de context de l'equip (separades del model), on n'hi hagi definides a config/<slug>.json
    from . import context
    for slug in slugs:
        cfgp = os.path.join(os.path.dirname(__file__), '..', 'config', f'{slug}.json')
        if os.path.exists(cfgp) and json.load(open(cfgp)).get('hipotesis_context'):
            ctx, _ = context.run(model, P, bt, slug, scale, SELECTED, resum[slug]['participacio']['central'])
            ctx.to_csv(os.path.join(OUT, f'escenaris_context_{slug}.csv'), index=False)
            context.sensitivity(model, P, slug, resum[slug]['participacio']['central']).to_csv(
                os.path.join(OUT, f'sensibilitat_context_{slug}.csv'), index=False)
    json.dump(dict(model=SELECTED, escala=scale, kappa_participacio=kappa, matriu=mat.reset_index().to_dict('records')),
              open(os.path.join(OUT, 'resum_motor.json'), 'w'), ensure_ascii=False, indent=1, default=float)
    return P, bt, mat, resum, scale, cal, tb


if __name__ == '__main__':
    P, bt, mat, resum, scale, cal, tb = main(sys.argv[1:] or None)
    pd.set_option('display.width', 250)
    print(mat.round(3).to_string()); print(cal.round(3).to_string()); print('escala', scale)
    v = resum.get('viladecans')
    if v:
        print(json.dumps({k: v[k] for k in ('participacio', 'altres_llistes')}, ensure_ascii=False))
        for f, c in v['candidatures'].items():
            print(f, {k: c[k] for k in ('pct', 'pct_p10', 'pct_p90', 'vots', 'regidors', 'regidors_p10', 'regidors_p90', 'prob_majoria', 'prob_primera_forca')})
