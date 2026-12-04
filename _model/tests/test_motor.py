"""Proves del motor estadístic: python -m pytest _model/tests"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import numpy as np
from model.evaluate import dhondt
from model.families import family
from model.panel import build
from model.data import load, shares


def test_dhondt_ple_2023_viladecans():
    e = load('viladecans')['eleccions']['M20231']
    v = e['valids']
    # Llistes reals de M2023 (vots oficials del dossier)
    lists = {'PSC': 9689, 'ERC': 4817, 'PP': 2704, 'VOX': 2513, 'COM': 2153, 'CM': 864, 'Cs': 861, 'ATL': 767, 'ARA': 285, 'VAL': 183}
    s = dhondt({k: 100 * x / v for k, x in lists.items()}, 100 * e['blancs'] / v, 25)
    assert s == {'PSC': 12, 'ERC': 5, 'PP': 3, 'VOX': 3, 'COM': 2, 'CM': 0, 'Cs': 0, 'ATL': 0, 'ARA': 0, 'VAL': 0}


def test_dhondt_barrera_sobre_valids_amb_blanc():
    s = dhondt({'A': 50, 'B': 45, 'C': 4.9}, 0.1, 25)
    assert s['C'] == 0 and sum(s.values()) == 25


def test_families():
    assert family('PSC-CP', True) == 'PSC' and family('ERC-AM', True) == 'ERC' and family('VECP-C', True) == 'COM'
    assert family('CM', True) == 'JUN' and family('PSOE-H', False) == 'OTH' and family('A TU LADO VECINOS MUNICIPALISTAS', True) == 'LOC'
    assert family('GBeC - ERC - Avancem - MES - AM', True) == 'MIX'


def test_sense_leakage():
    P = build(include_target='M20271')
    from model.data import tkey
    for _, r in P.drop_duplicates(['mun', 'mid']).iterrows():
        for k in ('g_id', 'gn_id', 'a_id'):
            if r[k]:
                assert tkey(r[k]) < tkey(r.mid), (r.mun, r.mid, k, r[k])


def test_shares_sumen_100():
    for e in load('viladecans')['eleccions'].values():
        s = shares(e)
        tot = sum(v for k, v in s.items() if np.isfinite(v)) + 100 * e['fam'].get('MIX', 0) / e['valids']
        assert abs(tot - 100) < 0.6, (e['id'], tot)
