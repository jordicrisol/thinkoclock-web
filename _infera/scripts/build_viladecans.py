# Dades de l'informe interactiu «Viladecans després del 29N» (infera/viladecans).
# Fonts: simulador VILADECANS 2027 (seccions i geometries), dossier electoral, panel del motor
# i les xifres de l'informe definitiu (4/12/2026) que surten del model de perfils (CEO 2026), fora del repositori.
import json, os
from collections import defaultdict
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
V = os.path.join(R, '_viladecans2027/src/data')
sec26 = json.load(open(os.path.join(V, 'sections-2026.json')))['G2026']
old = json.load(open(os.path.join(V, 'sections.json')))
geo26 = json.load(open(os.path.join(V, 'geo-seccions-2026.json')))['features']
geo23 = json.load(open(os.path.join(V, 'geo-seccions.json')))['features']
el = json.load(open(os.path.join(R, '_dades-electorals/municipis/viladecans/eleccions.json')))['eleccions']

def r(x, n=1): return round(x, n)
def shares(d):
    val = sum(d['votes'].values()) + d.get('blank', 0)
    return {k: 100 * v / val for k, v in d['votes'].items()}, val

def tot(secs):
    t = {'census': 0, 'voters': 0, 'blank': 0, 'null': 0, 'votes': defaultdict(int)}
    for s in secs.values():
        for k in ('census', 'voters', 'blank', 'null'): t[k] += s.get(k, 0)
        for k, v in s['votes'].items(): t['votes'][k] += v
    return t

T26, T23, TM = tot(sec26), tot(old['G2023']), tot(old['M2023'])
p26, _ = shares(T26); p23, _ = shares(T23)
fams = ['PSC', 'PP', 'ERC', 'VOX', 'COM', 'JUN']
resultat = [{'f': f, 'p': r(p26.get(f, 0)), 'p23': r(p23.get(f, 0)), 'v': T26['votes'].get(f, 0), 'v23': T23['votes'].get(f, 0)} for f in fams]
alt26 = sum(v for k, v in T26['votes'].items() if k not in fams) + T26['blank'] + T26['null']
alt23 = sum(v for k, v in T23['votes'].items() if k not in fams) + T23['blank'] + T23['null']
saldos = sorted([{'f': x['f'], 'd': x['v'] - x['v23']} for x in resultat] + [{'f': 'ALT', 'd': alt26 - alt23}], key=lambda x: -x['d'])

# seccions 2026: percentatges, participació i diferència amb el 23J
GRUPS = [['01-014', '01-019'], ['01-018', '01-020', '02-028']]
def grup(s):
    for g in GRUPS:
        if s in g: return g
    return [s]
seccions = {}
for s, d in sec26.items():
    p, val = shares(d)
    g = grup(s)
    a = {'votes': defaultdict(int), 'blank': 0}; b = {'votes': defaultdict(int), 'blank': 0}
    for x in g:
        if x in sec26:
            for k, v in sec26[x]['votes'].items(): a['votes'][k] += v
            a['blank'] += sec26[x].get('blank', 0)
        if x in old['G2023']:
            for k, v in old['G2023'][x]['votes'].items(): b['votes'][k] += v
            b['blank'] += old['G2023'][x].get('blank', 0)
    pa, _ = shares(a); pb, _ = shares(b) if sum(b['votes'].values()) else ({}, 0)
    seccions[s] = {'p': {k: r(v) for k, v in p.items() if k in fams}, 'part': r(100 * d['voters'] / d['census']), 'cens': d['census'],
                   'vots': d['votes'].get('PSC', 0), 'dPSC': r(pa.get('PSC', 0) - pb['PSC'], 1) if pb else None, 'grup': len(g) > 1}
# tipus de secció: tret on més s'allunya de la mitjana (en desviacions estàndard)
import statistics as st
traits = {'Feu socialista': lambda x: x['p'].get('PSC', 0), 'Avanç PP': lambda x: x['p'].get('PP', 0), 'Pressió Vox': lambda x: x['p'].get('VOX', 0),
          'Esquerra plural': lambda x: x['p'].get('ERC', 0) + x['p'].get('COM', 0), 'Desmobilització': lambda x: -x['part']}
z = {}
for k, fn in traits.items():
    vals = [fn(x) for x in seccions.values()]; m, sd = st.mean(vals), st.pstdev(vals)
    z[k] = {s: (fn(x) - m) / sd for s, x in seccions.items()}
for s in seccions: seccions[s]['tipus'] = max(traits, key=lambda k: z[k][s])
compte = defaultdict(int)
for x in seccions.values(): compte[x['tipus']] += 1

# sèrie del PSC i participació per tipus d'elecció
def pct(e, sig='PSC'):
    v = sum(c['vots'] for c in e['candidatures'] if c['sigles'].startswith(sig))
    return r(100 * v / e['valids']) if e['valids'] else None
serie = {'M': [[e['any'], pct(e)] for e in el if e['id'][0] == 'M' and e['any'] >= 2015],
         'G': [[e['any'] + (0.5 if e['id'] == 'G20192' else 0), pct(e)] for e in el if e['id'][0] == 'G' and e['any'] in (2015, 2019, 2023) and e['id'] not in ('G20192',)]}
serie['G'].append([2026.9, r(p26['PSC'])])
part = defaultdict(list)
for e in el:
    if e.get('cens'): part[e['id'][0]].append([e['any'], r(100 * e['votants'] / e['cens'])])
part['G'].append([2026.9, r(100 * T26['voters'] / T26['census'])])

geo = {'s26': [{'s': f['s'], 'g': f['g']} for f in geo26 if f['s'] in sec26]}
out = {'resultat': resultat, 'participacio29n': r(100 * T26['voters'] / T26['census']), 'participacio23J': r(100 * T23['voters'] / T23['census']),
       'votants': [T23['voters'], T26['voters']], 'saldos': saldos, 'seccions': seccions, 'tipusCompte': compte, 'serie': serie,
       'participacio': part, 'geo': geo, 'cens29': T26['census'], 'M2023': {k: v for k, v in TM['votes'].items()}}
# model de perfils (privat, fora del repositori públic)
pf = os.path.join(R, '_infera/privat/viladecans/perfils-29n.json')
if os.path.exists(pf):
    P = json.load(open(pf))
    for x in P['seccions']:
        if x['s'] in seccions:
            g = x['grups']
            seccions[x['s']].update({'renda': x['renda'], 'bossa': x['bossa'], 'abstJoves': g['18-44 anys']['nAbst'],
                                     'voxRB': g['Renda baixa']['nVox'], 'tipusModel': x['tipus']})
    out['perfils'] = {'municipi': P['municipi'], 'tipologia': P['tipologia'], 'lectura': P['lectura'], 'font': P['font']}
os.makedirs(os.path.join(R, '_infera/src/informes'), exist_ok=True)
json.dump(out, open(os.path.join(R, '_infera/src/informes/viladecans-dades.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({x['f']: (x['p'], x['p23']) for x in resultat}, out['participacio29n'], out['participacio23J'], saldos, dict(compte), serie)
print(sorted(((s, x['dPSC']) for s, x in seccions.items() if x['dPSC'] is not None), key=lambda t: t[1])[:5])
