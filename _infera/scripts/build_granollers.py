# Dades de l'informe interactiu «Granollers després del 29N» (infera/granollers).
# Fonts: simulador GRANOLLERS 2027 (geometria), dossier electoral i el paquet de l'informe definitiu (7/12/2026),
# que és privat (privat/granollers/: taula per secció, perfils CEO i dades de l'informe).
import csv, json, os
from collections import Counter
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
PV = os.path.join(R, '_infera/privat/granollers')
geo = json.load(open(os.path.join(R, '_granollers2027/src/data/geo-seccions-2026.json')))['features']
el = json.load(open(os.path.join(R, '_dades-electorals/municipis/granollers/eleccions.json')))['eleccions']
K = json.load(open(os.path.join(PV, 'data.json'))); rows = list(csv.DictReader(open(os.path.join(PV, 'seccions.csv'))))
PF = json.load(open(os.path.join(PV, 'perfils.json'))); LG = json.load(open(os.path.join(PV, 'legends.json')))['tipus']
r = lambda x, n=1: round(float(x), n)
n29, g23 = K['n29'], K['g23']
fams = ['PSC', 'ERC', 'PP', 'JUN', 'VOX', 'COM']
pct23 = g23['pct']
resultat = [{'f': f, 'p': r(n29['pct'][f]), 'p23': r(pct23.get(f, 0)), 'v': n29['vots'][f], 'v23': g23['vots'].get(f, 0)} for f in fams]
D = K['delta']; saldos = sorted([{'f': f, 'd': D[f]} for f in ['ERC', 'PP', 'VOX', 'JUN', 'PSC', 'CUP', 'COM']] + [{'f': 'ALT', 'd': D['ALT_blanc']}], key=lambda x: -x['d'])
TN = {k: LG['names'][k] for k in LG['names']}
secc = {}
for x in rows:
    s = x['s']; secc[s] = {'p': {'PSC': r(x['psc29']), 'PP': r(x['pp29']) if float(x['pp29']) > 0 else None, 'VOX': r(x['vox29']), 'ERC': r(x['erc29']), 'COM': r(x['com29']), 'JUN': r(x['jun29'])},
        'part': r(x['part29']), 'cens': int(x['cens29']), 'dPSC': r(x['dpsc']), 'bossa': int(float(x['bossa'])), 'nous': int(float(x['nous'])), 'partM23': r(x['partm23']),
        'ac24': r(x['ac24']), 'voxv': int(float(x['voxv29'])), 'tipus': TN[x['tipus']], 'psc23': r(x['psc23'])}
order = ['M', 'G']
serie = {'M': [[x['any'], r(x['psc'])] for x in K['serie'] if x['tipus'] == 'M'], 'G': [[x['any'] + (0.4 if x['id'].endswith('2') else 0), r(x['psc'])] for x in K['serie'] if x['tipus'] == 'G']}
part = {}
for e in el:
    if e.get('cens'): part.setdefault(e['id'][0], []).append([e['any'], r(100 * e['votants'] / e['cens'])])
part['G'].append([2026.9, r(n29['part'])])
# perfils al format comú
NMG = {'18-44': '18-44 anys', '45-64': '45-64 anys', '65+': '65+ anys', 'Baixa': 'Renda baixa', 'Mitjana': 'Renda mitjana', 'Alta': 'Renda alta',
       'Bàsics': 'Estudis bàsics', 'Mitjans': 'Estudis mitjans', 'Superiors': 'Estudis superiors', 'Dones': 'Dones', 'Homes': 'Homes', 'Dones 18-44': 'Dones 18-44', 'Homes 18-44': 'Homes 18-44'}
KEYS = {'PSC': 'PSC', 'PP': 'PP', 'ERC': 'ERC', 'COM': 'Comuns', 'VOX': 'Vox', 'JUN': 'Junts', 'ALT': 'Altres'}
mun = [{'grup': 'Total', 'n': n29['cens'], **{KEYS[f]: r(n29['pct'].get(f, 0)) for f in KEYS}, 'Abst': r(100 - n29['part'])}]
for dim in ['edat', 'sexe', 'estudis', 'renda']:
    for g, v in PF[dim]['grups'].items():
        mun.append({'grup': NMG[g], 'n': v['n'], **{KEYS[f]: v['vot'].get(f, 0) for f in KEYS}, 'Abst': v['abst'], **{KEYS[f] + '_m': v['moe'] for f in KEYS}})
for g, v in PF['joves'].items():
    mun.append({'grup': NMG[g], 'n': v['n'], **{KEYS[f]: v['vot'].get(f, 0) for f in KEYS}, 'Abst': v['abst'], **{KEYS[f] + '_m': v['moe'] for f in KEYS}})
TT = {'Bastió socialista': "El PSC hi treu un 40% de mitjana. Mantenir-hi la mobilització.", 'Pressió de Vox': 'Barris treballadors, PSC fort i Vox a l’alça: seguretat, convivència i fets concrets.',
      'Baixa participació': 'Hi vota un 41% a les municipals i el PSC hi és fort: mobilitzar més que convèncer.', 'Avanç del PP': 'Sobretot al districte 3: gestió, habitatge i serveis.',
      'Centre catalanista': 'Hi pesen Junts, Primàries i Aliança, i el PSC és més feble (26%).', 'Esquerra plural': "Hi pesen ERC i Comuns: vot de transferència cap a l'alcaldessa."}
tip = [{'id': LG['names'][k], 'color': LG['cols'][k], 'text': TT[LG['names'][k]]} for k in ['PSC', 'VOX', 'ABS', 'PP', 'JUN', 'ESQ']]
out = {'resultat': resultat, 'participacio29n': r(n29['part']), 'participacio23J': r(g23['part']), 'votants': [g23['votants'], n29['votants']], 'cens29': n29['cens'],
       'saldos': saldos, 'seccions': secc, 'tipusCompte': dict(Counter(x['tipus'] for x in secc.values())), 'serie': serie, 'participacio': part,
       'geo': {'s26': [{'s': f['s'], 'g': f['g']} for f in geo if f['s'] in secc]},
       'perfils': {'municipi': mun, 'tipologia': tip, 'font': PF['nota'] + ' És una estimació de zona calibrada al municipi, no una enquesta de Granollers.',
                   'lectura': ['El PSC s’aguanta en la gent gran i en les rendes i els estudis més baixos.', 'Entre els menors de 45 anys, el PSC només treu 4 punts a ERC i Podem, i Vox és la tercera força.', 'A les rendes altes, ERC i Podem gairebé empata amb el PSC.']}}
json.dump(out, open(os.path.join(R, '_infera/src/informes/granollers-dades.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(resultat, saldos, out['tipusCompte'], len(out['geo']['s26']), sum(x['bossa'] for x in secc.values()))
