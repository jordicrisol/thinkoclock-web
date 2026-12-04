"""Projecció de les municipals de 2027 amb el model seleccionat (o qualsevol de la bateria)."""
from __future__ import annotations
import json, os
import numpy as np
import pandas as pd
from .models import FAMS
from .evaluate import assemble, seats_of

CONFIG = os.path.join(os.path.dirname(__file__), '..', 'config')


def oferta(slug: str, panel: pd.DataFrame) -> dict:
    """Oferta electoral 2027 (famílies que es presenten). Per defecte: les que es van presentar el 2023, sense Cs.
    Es pot fixar a config/<slug>.json → {"oferta2027": {"CS": false, "CUP": true, ...}}."""
    p = panel[(panel.mun == slug) & (panel.year == 2023)]
    ran = {r.fam: bool(r.ran) for _, r in p.iterrows() if r.fam in FAMS}
    ran['CS'] = False  # Ciutadans: sense estructura municipal el 2027 (supòsit per defecte, revisable)
    cfg = os.path.join(CONFIG, f'{slug}.json')
    if os.path.exists(cfg):
        ran.update(json.load(open(cfg)).get('oferta2027', {}))
    return ran


def bloc_erc_com(rows: pd.DataFrame) -> pd.DataFrame:
    """29N: ERC i Podem van en una sola llista. No hi ha manera de separar-ne el vot sense supòsits externs.
    Decisió: el senyal de les generals per a ERC i Comuns es calcula com a BLOC (ERC+Comuns 2026 / ERC+Comuns 2023)
    i s'aplica igual a totes dues famílies. No s'inventa cap repartiment de Podem."""
    r = rows.copy()
    i_e, i_c = r.index[r.fam == 'ERC'], r.index[r.fam == 'COM']
    if len(i_e) and len(i_c):
        g = r.loc[i_e[0], 'g'] + r.loc[i_c[0], 'g']
        gn = r.loc[i_e[0], 'gn'] + r.loc[i_c[0], 'gn']
        R = g / gn if gn > 0 else 1.0
        for i in (i_e[0], i_c[0]):
            r.loc[i, 'g'] = r.loc[i, 'gn'] * R
            r.loc[i, 'dgn'] = r.loc[i, 'g'] - r.loc[i, 'gn']
            r.loc[i, 'dgi'] = r.loc[i, 'g'] - r.loc[i, 'gi']
            r.loc[i, 'dg'] = r.loc[i, 'g'] - r.loc[i, 'gp']
    return r


def target_rows(panel: pd.DataFrame, slug: str, mid='M20271') -> pd.DataFrame:
    t = panel[(panel.mun == slug) & (panel.mid == mid) & panel.fam.isin(FAMS)].copy()
    ran = oferta(slug, panel)
    t['ran'] = t.fam.map(lambda f: ran.get(f, False))
    t = bloc_erc_com(t)
    return t[t.ran == True]


def point(model, panel: pd.DataFrame, slug: str, mid='M20271') -> dict:
    t = target_rows(panel, slug, mid)
    pred = model.predict(t)
    a = assemble(t, pred)
    a['n_seats'] = int(panel[(panel.mun == slug) & (panel.year == 2023)].n_seats.iloc[0])
    a['seats'] = seats_of(a, a['n_seats'])
    return a
