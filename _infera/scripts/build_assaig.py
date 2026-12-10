# Dades dels informes d'assaig (infera/<slug>) dels municipis traslladats des dels simuladors: Lleida, Manresa, Reus i Badalona.
# Fonts públiques: simulador del municipi (seccions i geometries), dossier electoral (_dades-electorals) i recompte del 29N (dades29n).
# Si el simulador té el 29N per secció (sections-2026.json), els mapes són del 29N; si no, de les municipals de 2023 (i el 23J com a referència).
# Ús: python3 scripts/build_assaig.py [slug ...]
import json, os, sys, statistics as st
from collections import defaultdict
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
MUNS = {'lleida': ('_lleida2027', 'lleida', 'PSC'), 'manresa': ('_manresa', 'manresa', 'ERC'), 'reus': ('_reus2027', 'reus', 'ERC'), 'badalona': ('_badalona', 'badalona', 'ERC')}
r = lambda x, n=1: round(x, n)
FAMP = {'ERC': ('ERC', 'ESQUERRA', 'ESQUERRA REPUBLICANA'), 'PSC': ('PSC',)}

def sh(d):
    val = sum(d['votes'].values()) + d.get('blank', 0)
    return {k: 100 * v / val for k, v in d['votes'].items()} if val else {}
def tot(secs):
    t = {'census': 0, 'voters': 0, 'blank': 0, 'null': 0, 'votes': defaultdict(int)}
    for x in secs.values():
        for k in ('census', 'voters', 'blank', 'null'): t[k] += x.get(k, 0)
        for k, v in x['votes'].items(): t['votes'][k] += v
    return t
def pct(e, f):
    v = sum(c['vots'] for c in e['candidatures'] if (c['sigles'] or '').upper().startswith(FAMP[f]) or (c['nom'] or '').upper().startswith(FAMP[f]))
    return r(100 * v / e['valids']) if e['valids'] else None

def build(slug):
    src, mun, P = MUNS[slug]; V = os.path.join(R, src, 'src/data')
    old = json.load(open(os.path.join(V, 'sections.json')))
    p26 = os.path.join(V, 'sections-2026.json'); has26 = os.path.exists(p26)
    base = json.load(open(p26))['G2026'] if has26 else old['M2023']
    geo = json.load(open(os.path.join(V, 'geo-seccions-2026.json' if has26 else 'geo-seccions.json')))['features']
    el = json.load(open(os.path.join(R, f'_dades-electorals/municipis/{mun}/eleccions.json')))['eleccions']
    d29 = json.load(open(os.path.join(R, 'dades29n', f'{slug}.json')))
    fam29 = defaultdict(int)
    for c in d29['candidatures']: fam29[c['familia']] += c['vots']
    val29 = sum(fam29.values()) + d29['blancs']
    T23 = tot(old['G2023']); p23 = sh(T23); TM = tot(old['M2023'])
    fams = [f for f, _ in sorted(fam29.items(), key=lambda t: -t[1]) if f not in ('ALT', 'LOC') and fam29[f] / val29 > 0.01]
    resultat = [{'f': f, 'p': r(100 * fam29[f] / val29), 'p23': r(p23.get(f, 0)), 'v': fam29[f], 'v23': T23['votes'].get(f, 0)} for f in fams]
    alt29 = val29 - sum(fam29[f] for f in fams) + d29['nuls']; alt23 = T23['voters'] - sum(T23['votes'].get(f, 0) for f in fams)
    saldos = sorted([{'f': x['f'], 'd': x['v'] - x['v23']} for x in resultat] + [{'f': 'ALT', 'd': alt29 - alt23}], key=lambda x: -x['d'])
    secc = {}
    for s, d in base.items():
        p = sh(d); g23 = old['G2023'].get(s); m23 = old['M2023'].get(s)
        pg = sh(g23) if g23 else {}; pm = sh(m23) if m23 else {}
        x = {'p': {k: r(v) for k, v in p.items() if k not in ('ALT', 'LOC')}, 'part': r(100 * d['voters'] / d['census']) if d['census'] else None, 'cens': d['census'],
             'vots': d['votes'].get(P, 0), 'ercM23': (m23 or {}).get('votes', {}).get(P, 0), 'ercG23': (g23 or {}).get('votes', {}).get(P, 0),
             'partM23': r(100 * m23['voters'] / m23['census']) if m23 and m23['census'] else None}
        x['d'] = r(p.get(P, 0) - (pg.get(P, 0) if has26 else pg.get(P, 0))) if pg else None  # 29N − 23J (o municipals − 23J)
        x['propi'] = x['ercM23'] - x['ercG23']  # vot municipal propi del 2023: vots a les municipals menys vots a les generals
        if has26: x['dorm'] = x['vots'] - x['ercM23']
        secc[s] = x
    serie = []
    for e in el:
        if e['any'] >= 2015 and e['id'][0] in 'MGAE': serie.append({'id': e['id'], 't': e['id'][0], 'any': e['any'] + (0.4 if e['id'].endswith('2') else 0), 'ERC': pct(e, 'ERC'), 'PSC': pct(e, 'PSC')})
    serie.append({'id': 'G2026', 't': 'G', 'any': 2026.9, 'ERC': r(100 * fam29['ERC'] / val29), 'PSC': r(100 * fam29['PSC'] / val29)})
    part = defaultdict(list)
    for e in el:
        if e.get('cens'): part[e['id'][0]].append([e['any'], r(100 * e['votants'] / e['cens'])])
    part['G'].append([2026.9, d29['participacio']])
    out = {'base': 'G2026' if has26 else 'M2023', 'partit': P, 'resultat': resultat, 'saldos': saldos, 'participacio29n': d29['participacio'], 'participacio23J': r(100 * T23['voters'] / T23['census']),
           'votants': [T23['voters'], d29['votants']], 'seccions': secc, 'participacio': part, 'geo': {'s26': [{'s': f['s'], 'g': f['g']} for f in geo if f['s'] in secc]},
           'cens29': d29['cens'], 'erc29': fam29[P], 'ercM23': TM['votes'].get(P, 0), 'ercG23': T23['votes'].get(P, 0), 'M2023': dict(TM['votes']),
           'partM23': r(100 * TM['voters'] / TM['census']), 'nseccions': len(secc)}
    if P == 'PSC':  # format de l'informe del PSC (Viladecans)
        out['serie'] = {'M': [[x['any'], x['PSC']] for x in serie if x['t'] == 'M'], 'G': [[x['any'], x['PSC']] for x in serie if x['t'] == 'G' and not x['id'].endswith('2')]}
        for s, x in secc.items(): x['dPSC'] = x['d']; x['grup'] = False
        # tipus de secció: tret on més s'allunya de la mitjana
        traits = {'Feu socialista': lambda x: x['p'].get('PSC', 0), 'Avanç PP': lambda x: x['p'].get('PP', 0), 'Pressió Vox': lambda x: x['p'].get('VOX', 0),
                  'Espai sobiranista': lambda x: x['p'].get('ERC', 0) + x['p'].get('JUN', 0), 'Desmobilització': lambda x: -(x['part'] or 0)}
        z = {}
        for k, fn in traits.items():
            vals = [fn(x) for x in secc.values()]; m, sd = st.mean(vals), st.pstdev(vals) or 1
            z[k] = {s: (fn(x) - m) / sd for s, x in secc.items()}
        cnt = defaultdict(int)
        for s in secc: secc[s]['tipus'] = max(traits, key=lambda k: z[k][s]); cnt[secc[s]['tipus']] += 1
        out['tipusCompte'] = cnt
    else:
        out['serie'] = serie
    os.makedirs(os.path.join(R, '_infera/src/informes'), exist_ok=True)
    json.dump(out, open(os.path.join(R, f'_infera/src/informes/{slug}-dades.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(slug, out['base'], len(secc), 'seccions,', len(out['geo']['s26']), 'geo ·', [(x['f'], x['p'], x['p23']) for x in resultat], 'part', out['participacio29n'], out['participacio23J'], 'M23', out['partM23'])
    return out

for s in (sys.argv[1:] or MUNS): build(s)
