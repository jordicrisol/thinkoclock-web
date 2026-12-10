# Dades de l'informe interactiu «Roses després del 29N» (infera/roses). Fonts: simulador ROSES 2027 (geometria),
# dossier electoral i el paquet de l'informe definitiu (privat/roses/dades_deck.json: seccions, perfils CEO, prioritats, bosses).
import json, os
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
K = json.load(open(os.path.join(R, '_infera/privat/roses/dades_deck.json')))
geo = json.load(open(os.path.join(R, '_roses/src/data/geo-seccions.json')))['features']
m23, g23, a24 = K['sec_m23'], K['sec_g23'], K['sec_a24']
secc = {}
for s, x in m23.items():
    g, a = g23.get(s, {}), a24.get(s, {})
    secc[s] = {'cens': x['cens'], 'part': x['part'], 'erc': x['ERC'], 'psc': x['PSC'], 'jun': x['JUN'], 'lli': x['LLI'], 'gdp': x['GDP'], 'vox': x['VOX'], 'pp': x['PP'],
               'ercG': g.get('ERC'), 'var': round(x['ERC'] - g.get('ERC', 0), 1) if g else None, 'dreta': a.get('DRETA'), 'ac': a.get('AC'),
               'abst': x['cens'] - x['votants'], 'ercVots': round(x['ERC'] * x['valids'] / 100)}
for p in K['prioritats']:
    if p['seccio'] in secc: secc[p['seccio']].update({'potencial': p['potencial'], 'prioritat': p['prioritat'], 'gdpVots': p['gdp_vots']})
part = {}
for e in K['serie']:
    part.setdefault(e['id'][0], []).append([e['any'] + (0.4 if e['id'].endswith('2') else 0), e['part']])
for k in part: part[k].sort()
serie = {t: [[e['any'] + (0.4 if e['id'].endswith('2') else 0), e['erc']] for e in K['serie'] if e['id'][0] == t and e['erc'] is not None] for t in 'MG'}
out = {'r29': K['29n'], 'seccions': secc, 'serie': serie, 'participacio': part, 'perfils': K['perfils'], 'bosses': K['bosses'], 'prioritats': K['prioritats'],
       'geo': [{'s': f['s'], 'g': f['g']} for f in geo if f['s'] in secc]}
json.dump(out, open(os.path.join(R, '_infera/src/informes/roses-dades.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(secc), len(out['geo']), sorted(secc)[:3], {s: (x['erc'], x['var'], x['dreta'], x.get('potencial')) for s, x in list(secc.items())[:3]})
