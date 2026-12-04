"""Càrrega dels dossiers oficials (_dades-electorals) i del 29N (dades29n) en un format comú.

Una elecció = dict amb: id, tipus (M/G/A/E), data (any, ordre), cens, votants, nuls, blancs, valids,
fam (vots per família), mixed (famílies no comparables per coalicions mixtes).
Percentatges sempre sobre VÀLIDS (candidatures + blanc), com la barrera de la LOREG.
"""
from __future__ import annotations
import json, os
from collections import defaultdict
from .families import family, MIXED, FAMILIES

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOSSIERS = os.path.join(ROOT, '_dades-electorals', 'municipis')
DADES29N = os.path.join(ROOT, 'dades29n')

# Ordre cronològic dins de l'any (mes aproximat) per evitar data leakage.
# Les europees que coincideixen el mateix dia que les municipals (1987, 1999, 2019) NO es poden fer servir
# per predir aquella municipal: es marquen amb el mateix ordre i el filtre és estricte (<).
MONTH = {
    'G19771': 6, 'G19791': 3, 'M19791': 4, 'A19801': 3, 'G19821': 10, 'M19831': 5, 'A19841': 4, 'G19861': 6,
    'E19871': 6, 'M19871': 6, 'A19881': 5, 'E19891': 6, 'G19891': 10, 'M19911': 5, 'A19921': 3, 'G19931': 6,
    'E19941': 6, 'A19951': 11, 'M19951': 5, 'G19961': 3, 'A19991': 10, 'E19991': 6, 'M19991': 6, 'G20001': 3,
    'A20031': 11, 'M20031': 5, 'E20041': 6, 'G20041': 3, 'A20061': 11, 'M20071': 5, 'G20081': 3, 'E20091': 6,
    'A20101': 11, 'G20111': 11, 'M20111': 5, 'A20121': 11, 'E20141': 5, 'A20151': 9, 'G20151': 12, 'M20151': 5,
    'G20161': 6, 'A20171': 12, 'E20191': 5.9, 'G20191': 4, 'G20192': 11, 'M20191': 5.9, 'A20211': 2,
    'G20231': 7, 'M20231': 5, 'A20241': 5, 'E20241': 6, 'G20261': 11, 'M20271': 5,
}


def tkey(eid: str) -> float:
    """Temps continu (anys) per ordenar convocatòries."""
    return int(eid[1:5]) + MONTH.get(eid, 6) / 12


def _from_dossier(e: dict) -> dict:
    municipal = e['id'].startswith('M')
    fam, mixed = defaultdict(int), set()
    for c in e['candidatures']:
        f = family(c['sigles'], municipal)
        if f == 'MIX':
            mixed.update(MIXED[c['sigles']])
            fam['MIX'] += c['vots']
        else:
            fam[f] += c['vots']
    cand = sum(c['vots'] for c in e['candidatures'])
    blancs = e.get('blancs') or 0
    valids = e.get('valids') or (cand + blancs)
    seats = defaultdict(int)
    for c in e['candidatures']:
        if c.get('escons'):
            seats[family(c['sigles'], municipal)] += c['escons']
    loc = sorted((c['vots'] for c in e['candidatures'] if family(c['sigles'], municipal) in ('LOC', 'OTH', 'MIX')), reverse=True)
    return dict(id=e['id'], tipus=e['id'][0], t=tkey(e['id']), cens=e.get('cens'), votants=e.get('votants'),
                nuls=e.get('nuls'), blancs=blancs, valids=valids, cand=cand, fam=dict(fam), mixed=sorted(mixed),
                seats=dict(seats), n_seats=e.get('escons_total'), other_lists=[100 * v / valids for v in loc if v > 0])


def municipalities() -> list[str]:
    return sorted(d for d in os.listdir(DOSSIERS) if os.path.isdir(os.path.join(DOSSIERS, d)))


_29N_SLUG = {'mollet-del-valles': 'mollet'}


def load(slug: str) -> dict:
    d = json.load(open(os.path.join(DOSSIERS, slug, 'eleccions.json')))
    out = {'slug': slug, 'nom': d['municipi'], 'codi': d['codi'], 'eleccions': {}}
    for e in d['eleccions']:
        if e['id'][0] in 'MGAE':
            out['eleccions'][e['id']] = _from_dossier(e)
    # Generals del 29N (2026): recompte de l'Interior recollit la nit electoral (dades29n/<slug>.json)
    p = os.path.join(DADES29N, _29N_SLUG.get(slug, slug) + '.json')
    if os.path.exists(p):
        j = json.load(open(p))
        fam = defaultdict(int)
        for c in j['candidatures']:
            f = c.get('familia') or 'OTH'
            if (c.get('nom') or '').strip().lower() == 'alhora':
                f = 'ALH'
            fam[f if f in FAMILIES else 'OTH'] += c.get('vots') or 0
        cand = sum(fam.values())
        out['eleccions']['G20261'] = dict(id='G20261', tipus='G', t=tkey('G20261'), cens=j['cens'], votants=j['votants'],
                                          nuls=j['nuls'], blancs=j['blancs'], valids=cand + j['blancs'], cand=cand,
                                          fam=dict(fam), mixed=[], seats={}, n_seats=None,
                                          # 29N: Podem dins la llista d'ERC. L'ERC del 29N NO és homogènia amb l'ERC anterior.
                                          note='ERC+Podem conjunta', estat=j.get('estat'))
    return out


def shares(e: dict) -> dict:
    """% sobre vàlids per família; NaN per a famílies afectades per coalicions mixtes."""
    v = e['valids']
    r = {f: 100 * e['fam'].get(f, 0) / v for f in FAMILIES}
    for f in e['mixed']:
        r[f] = float('nan')
    r['LOC'] = 100 * e['fam'].get('LOC', 0) / v
    r['OTH'] = 100 * e['fam'].get('OTH', 0) / v
    r['BLANK'] = 100 * e['blancs'] / v
    return r


def turnout(e: dict) -> float:
    return 100 * e['votants'] / e['cens'] if e.get('cens') else float('nan')
