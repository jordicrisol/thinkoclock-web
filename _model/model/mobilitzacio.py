"""Mobilització diferencial del PSC: quant guanya (o perd) el PSC quan la participació municipal és més baixa
(o més alta) del que esperava el model de participació.

Mètode (fora de mostra, el mateix backtest del model S2):
  residu_PSC = resultat real − projecció S2            (punts sobre vàlids)
  sorpresa   = participació real − participació T1     (punts sobre cens)
  residu_PSC = a_municipi + e · sorpresa + error        (efectes fixos de municipi, errors agrupats per municipi)
Si e < 0, el PSC surt beneficiat quan vota menys gent del previst. A la projecció s'aplica
  ΔPSC = −e · (participació T1 − participació suposada), presos proporcionalment de la resta de candidatures.

Comprovacions que s'hi guarden:
  - sense efectes fixos i amb efectes fixos d'any (onada estatal),
  - només els 5 municipis del Baix Llobregat,
  - la relació transversal per secció censal (el PSC és més fort on es vota menys).

Execució:  cd _model && python -m model.mobilitzacio   → sortida/mobilitzacio_diferencial.json
"""
from __future__ import annotations
import json, os
import pandas as pd
import statsmodels.formula.api as smf

OUT = os.path.join(os.path.dirname(__file__), '..', 'sortida')
BAIX = ['viladecans', 'gava', 'sant-boi-de-llobregat', 'cornella-de-llobregat', 'esplugues-de-llobregat']
S2 = 'S2 · Swing generals + autonòmiques'


def dataset() -> pd.DataFrame:
    b = pd.read_csv(os.path.join(OUT, 'backtest_detall.csv'))
    t = pd.read_csv(os.path.join(OUT, 'participacio_backtest.csv'))
    d = b[(b.model == S2) & (b.fam == 'PSC') & (~b.entry)].copy()
    d['res'] = d.y - d.yhat
    t1 = t[t.model == 'T1'][['year', 'mun', 'y', 'yhat']].rename(columns={'y': 'T', 'yhat': 'That'})
    d = d.merge(t1, on=['year', 'mun'])
    d['surp'] = d['T'] - d['That']
    return d


def _fit(f, d):
    r = smf.ols(f, d).fit(cov_type='cluster', cov_kwds={'groups': d.mun.astype('category').cat.codes})
    return dict(e=round(float(r.params['surp']), 3), se=round(float(r.bse['surp']), 3), p=round(float(r.pvalues['surp']), 3), n=int(r.nobs))


def estimate() -> dict:
    d = dataset()
    main = _fit('res ~ surp + C(mun)', d)
    s = pd.read_csv(os.path.join(OUT, 'panel_seccions.csv'), dtype={'unit': str})
    s = s[(s.fam == 'PSC') & (s.mun == 'viladecans')]
    cross = smf.ols('y ~ turn + C(mid)', s).fit()
    return dict(
        elasticitat=-main['e'],
        principal=dict(especificacio='residu S2 del PSC ~ sorpresa de participació + efectes fixos de municipi', **main),
        comprovacions=dict(
            sense_efectes_fixos=_fit('res ~ surp', d),
            efectes_fixos_any=_fit('res ~ surp + C(year)', d),
            baix_llobregat=_fit('res ~ surp', d[d.mun.isin(BAIX)]),
            seccions_viladecans_transversal=round(float(cross.params['turn']), 3),
        ),
        lectura=('Per cada punt que la participació municipal queda per sota del que preveu el model de participació, '
                 'el PSC treu de mitjana uns 0,4 punts més del que projecta el model (12 municipis, 1995-2023). '
                 'És un efecte robust amb efectes fixos de municipi, però més feble i no significatiu si es controla '
                 "per l'any (part de l'efecte és l'onada estatal) i només amb el Baix Llobregat."),
    )


if __name__ == '__main__':
    r = estimate()
    json.dump(r, open(os.path.join(OUT, 'mobilitzacio_diferencial.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(r, ensure_ascii=False, indent=1))
