# Dades de l'informe interactiu «Mollet després del 29N» (infera/mollet). Totes públiques:
# simulador MOLLET 2027 (seccions i geometria), dossier electoral i 29N.
import json, os, statistics as st
from collections import defaultdict
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
V = os.path.join(R, '_mollet2027/src/data')
s26 = json.load(open(os.path.join(V, 'sections-2026.json')))['G2026']
old = json.load(open(os.path.join(V, 'sections.json')))
geo = json.load(open(os.path.join(V, 'geo-seccions-2026.json')))['features']
el = json.load(open(os.path.join(R, '_dades-electorals/municipis/mollet-del-valles/eleccions.json')))['eleccions']
d29 = json.load(open(os.path.join(R, 'dades29n/mollet.json')))
r = lambda x, n=1: round(x, n)

def sh(d):
    val = sum(d['votes'].values()) + d.get('blank', 0)
    return {k: 100 * v / val for k, v in d['votes'].items()}
def tot(secs):
    t = {'census': 0, 'voters': 0, 'blank': 0, 'votes': defaultdict(int)}
    for x in secs.values():
        for k in ('census', 'voters', 'blank'): t[k] += x.get(k, 0)
        for k, v in x['votes'].items(): t['votes'][k] += v
    return t
# 29N: recompte oficial municipal (dades29n); 23J: dossier per secció
fam29 = defaultdict(int)
for c in d29['candidatures']: fam29[c['familia']] += c['vots']
val29 = sum(fam29.values()) + d29['blancs']
T23 = tot(old['G2023']); p23 = sh(T23)
fams = ['PSC', 'ERC', 'PP', 'VOX', 'COM', 'JUN']
resultat = [{'f': f, 'p': r(100 * fam29.get(f, 0) / val29), 'p23': r(p23.get(f, 0)), 'v': fam29.get(f, 0)} for f in fams]
part23 = r(100 * T23['voters'] / T23['census'])

secc = {}
for s, d in s26.items():
    p = sh(d); p23s = sh(old['G2023'][s]); m23 = old['M2023'][s]
    secc[s] = {'p': {k: r(v) for k, v in p.items() if k in fams}, 'part': r(100 * d['voters'] / d['census']), 'cens': d['census'],
               'erc': d['votes'].get('ERC', 0), 'ercM23': m23['votes'].get('ERC', 0), 'dERC': r(p.get('ERC', 0) - p23s.get('ERC', 0)),
               'dorm': d['votes'].get('ERC', 0) - m23['votes'].get('ERC', 0), 'ercVsCom': p.get('ERC', 0) > p.get('COM', 0),
               'ercVsComM23': sh(m23).get('ERC', 0) > sh(m23).get('COM', 0)}
# sèrie ERC i PSC (totes les eleccions 2015–2026)
FAM = {'ERC': ('ERC', 'ESQUERRA', 'ARA MOLLET'), 'PSC': ('PSC',)}
def pct(e, f):
    v = sum(c['vots'] for c in e['candidatures'] if (c['sigles'] or '').upper().startswith(FAM[f]) or (c['nom'] or '').upper().startswith(FAM[f]))
    return r(100 * v / e['valids']) if e['valids'] else None
serie = []
for e in el:
    if e['any'] >= 2015: serie.append({'id': e['id'], 't': e['id'][0], 'any': e['any'] + (0.4 if e['id'].endswith('2') else 0), 'ERC': pct(e, 'ERC'), 'PSC': pct(e, 'PSC')})
serie.append({'id': 'G2026', 't': 'G', 'any': 2026.9, 'ERC': r(100 * fam29['ERC'] / val29), 'PSC': r(100 * fam29['PSC'] / val29)})
part = defaultdict(list)
for e in el:
    if e.get('cens'): part[e['id'][0]].append([e['any'], r(100 * e['votants'] / e['cens'])])
part['G'].append([2026.9, d29['participacio']])
out = {'resultat': resultat, 'participacio29n': d29['participacio'], 'participacio23J': part23, 'seccions': secc, 'serie': serie, 'participacio': part,
       'geo': {'s26': [{'s': f['s'], 'g': f['g']} for f in geo if f['s'] in s26]}, 'ercM23': sum(x['ercM23'] for x in secc.values()), 'erc29': fam29['ERC']}
os.makedirs(os.path.join(R, '_infera/src/informes'), exist_ok=True)
json.dump(out, open(os.path.join(R, '_infera/src/informes/mollet-dades.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
ds = [x['dERC'] for x in secc.values()]; top = sorted(secc.items(), key=lambda t: -t[1]['dorm'])[:8]
print(resultat, d29['participacio'], part23, 'ERC>20:', sum(1 for x in secc.values() if x['p']['ERC'] > 20), 'dERC mean', r(st.mean(ds)), min(ds), max(ds),
      'dorm', sum(x['dorm'] for x in secc.values()), [(s, x['ercM23'], x['erc'], x['dorm']) for s, x in top], sum(x['dorm'] for _, x in top),
      'ERC>COM', sum(x['ercVsCom'] for x in secc.values()), sum(x['ercVsComM23'] for x in secc.values()))
