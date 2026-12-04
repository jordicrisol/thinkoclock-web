"""Incorporació d'enquestes municipals (p. ex. baròmetre del GESOP, gener de 2027) · preparat, a l'espera de dades.

Tres usos, de menys a més exigent, i cap substitueix el model sense validar-ho:

1. CALIBRAR L'EFECTE CANDIDATURA (hipòtesi H4) amb el vot creuat de l'enquesta:
   entre els qui diuen que votarien una altra força a les generals, quants votarien el PSC a les municipals,
   menys els qui fan el camí contrari. És una mesura directa del «vot dividit» a favor de la candidata.
   → split_ticket(df)

2. ESTIMACIÓ DE L'ENQUESTA amb ponderació per record de vot (raking al resultat real del 29N o de la municipal
   de 2023), perquè la mostra bruta sempre sobrerepresenta uns electorats i infrarepresenta uns altres.
   → recall_weighted(df, target)

3. COMBINAR MODEL I ENQUESTA (mitjana ponderada per la precisió de cada font, per candidatura):
   σ_model surt dels errors fora de mostra del model (0,13·√(p·(100−p))·escala);
   σ_enquesta = √(error mostral² · (1 + k)), amb k = sobreerror de les enquestes municipals.
   Per defecte k = 1,25 (l'error total sol ser 1,5 vegades el mostral); s'ha de recalibrar amb enquestes
   anteriors del GESOP a Viladecans comparades amb el resultat real, si en tenim.
   → combine(model_pct, poll_pct, n_eff)

Dades que cal demanar al GESOP (microdades o, com a mínim, taules creuades):
  - intenció directa de vot municipal (IDV) i intenció + simpatia, amb indecisos i abstenció separats;
  - record de vot a les municipals de 2023 i a les generals del 29N;
  - creuament IDV municipal × record/intenció general;
  - valoració i coneixement de l'alcaldessa i dels caps de llista;
  - mida de la mostra, dates de camp, mètode i pesos aplicats.
Format esperat (CSV, una fila per entrevista): idv_mun, rec_mun23, rec_gen26, pes (opcional).
Codis de partit: les famílies del motor (PSC, ERC, COM, PP, VOX, JUN, AC, ALH, ALT, ABS, NS).
"""
from __future__ import annotations
import numpy as np
import pandas as pd

PARTIES = ['PSC', 'ERC', 'COM', 'PP', 'VOX', 'JUN', 'AC', 'ALH', 'ALT']
NON_VOTE = {'ABS', 'NS', 'NC', 'BLANC', 'NUL'}


def _w(df):
    return df['pes'] if 'pes' in df else pd.Series(1.0, index=df.index)


def split_ticket(df: pd.DataFrame, party='PSC', general_col='rec_gen26') -> dict:
    """Saldo de vot dividit a favor de `party` (punts sobre els votants municipals declarats).
    + = guanya vot municipal de qui no el vota a les generals (efecte candidatura). Inclou error estàndard."""
    d = df[~df.idv_mun.isin(NON_VOTE) & ~df[general_col].isin(NON_VOTE)].copy()
    w = _w(d)
    gain = ((d.idv_mun == party) & (d[general_col] != party)).astype(float)
    loss = ((d.idv_mun != party) & (d[general_col] == party)).astype(float)
    x = gain - loss
    m = float(np.average(x, weights=w))
    n_eff = w.sum() ** 2 / (w ** 2).sum()
    se = float(np.sqrt(np.average((x - m) ** 2, weights=w) / n_eff))
    return dict(saldo_punts=100 * m, se_punts=100 * se, n_efectiu=float(n_eff), guanys=100 * float(np.average(gain, weights=w)),
                perdues=100 * float(np.average(loss, weights=w)))


def recall_weighted(df: pd.DataFrame, target: dict, recall_col='rec_gen26', iters=50) -> pd.Series:
    """Estimació de vot municipal (% sobre vot declarat) amb pesos ajustats perquè el record de vot reprodueixi
    `target` (resultat real, % per família, inclosa l'abstenció com a 'ABS' si es vol)."""
    d = df.copy()
    w = _w(d).astype(float).to_numpy(copy=True)
    cats = list(target)
    for _ in range(iters):
        for c in cats:
            mask = (d[recall_col] == c).values
            cur = w[mask].sum() / w.sum() * 100
            if cur > 0:
                w[mask] *= target[c] / cur
    d['w'] = w
    v = d[~d.idv_mun.isin(NON_VOTE)]
    return (v.groupby('idv_mun').w.sum() / v.w.sum() * 100).reindex(PARTIES).fillna(0)


def combine(model_pct: dict, poll_pct: dict, n_eff: float, scale: float = 1.0, k_overerror: float = 1.25) -> pd.DataFrame:
    """Mitjana ponderada per precisió entre model i enquesta, per candidatura, renormalitzada al total del model."""
    rows = []
    for f, pm in model_pct.items():
        pp = poll_pct.get(f)
        sm = 0.13 * np.sqrt(max(pm, .5) * (100 - max(pm, .5))) * scale
        if pp is None:
            rows.append(dict(candidatura=f, model=pm, enquesta=None, pes_enquesta=0.0, combinat=pm)); continue
        sp = np.sqrt(max(pp, .5) * (100 - max(pp, .5)) / n_eff * (1 + k_overerror))
        wp = sm ** 2 / (sm ** 2 + sp ** 2)
        rows.append(dict(candidatura=f, model=pm, enquesta=pp, sigma_model=sm, sigma_enquesta=sp, pes_enquesta=wp,
                         combinat=(1 - wp) * pm + wp * pp))
    out = pd.DataFrame(rows)
    out['combinat'] *= sum(model_pct.values()) / out.combinat.sum()
    return out
