# Genera _infera/src/data.json a partir de les fonts del repositori:
#   _model/sortida (motor estadístic v2), _dades-electorals (dossiers oficials), dades29n (29N)
#   i _infera/privat/informes/*.json (hipòtesis validades de cada informe post-29N).
# Ús: python3 _infera/scripts/build_data.py
import csv, json, glob, os, statistics as st
from collections import defaultdict

R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
S = os.path.join(R, '_model/sortida')
def rd(p): return list(csv.DictReader(open(os.path.join(S, p), encoding='utf-8')))
def f(x, n=2):
    try: return round(float(x), n)
    except (TypeError, ValueError): return None

NOMS = {'badalona': 'Badalona', 'cornella-de-llobregat': 'Cornellà', 'esplugues-de-llobregat': 'Esplugues', 'gava': 'Gavà',
        'granollers': 'Granollers', 'lleida': 'Lleida', 'manresa': 'Manresa', 'mollet-del-valles': 'Mollet', 'reus': 'Reus',
        'roses': 'Roses', 'sant-boi-de-llobregat': 'Sant Boi', 'viladecans': 'Viladecans'}
SLUG29 = {'mollet-del-valles': 'mollet'}
SIM = {'badalona': 'badalona2027', 'roses': 'roses2027', 'manresa': 'manresa2027', 'viladecans': 'viladecans2027',
       'granollers': 'granollers2027', 'reus': 'reus2027', 'mollet-del-valles': 'mollet2027', 'lleida': 'lleida2027'}
FAMS = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX', 'CUP', 'CS', 'AC', 'ALH', 'LOC']

# ---------- dades globals ----------
cob = []
for d in sorted(glob.glob(os.path.join(R, '_dades-electorals/municipis/*/'))):
    slug = os.path.basename(d.rstrip('/'))
    el = json.load(open(os.path.join(d, 'eleccions.json')))['eleccions']
    secc = json.load(open(os.path.join(d, 'seccions.json')))
    nsec = max((len(v) if isinstance(v, (list, dict)) else 0) for v in secc.values()) if isinstance(secc, dict) else 0
    tip = defaultdict(int)
    for e in el: tip[e['id'][0]] += 1
    part = [{'id': e['id'], 'any': e['any'], 'p': f(100 * e['votants'] / e['cens'], 1)} for e in el if e['id'][0] in 'MG' and e.get('cens')]
    cob.append({'slug': slug, 'nom': NOMS.get(slug, slug), 'n': len(el), 'tipus': dict(tip), 'des': min(e['any'] for e in el),
                'fins': max(e['any'] for e in el), 'seccions': nsec, 'simulador': SIM.get(slug), 'participacio': part, 'ids': [e['id'] for e in el]})

r29 = []
for p in sorted(glob.glob(os.path.join(R, 'dades29n/*.json'))):
    d = json.load(open(p)); fam = defaultdict(int)
    for c in d['candidatures']: fam[c['familia']] += c['vots']
    val = sum(fam.values()) + (d.get('blancs') or 0)
    r29.append({'slug': d['slug'], 'nom': d['municipi'], 'participacio': d['participacio'], 'cens': d['cens'],
                'pct': {k: round(100 * v / val, 2) for k, v in fam.items() if v}})

panel = rd('panel_municipal.csv')
mat = [{'model': m['model'], 'mae': f(m['MAE (pp)']), 'regidors': f(m['Regidors mal assignats / ple']), 'n': int(m['n'])} for m in rd('matriu_models.csv')]
corr = [{k: (f(v, 3) if k != 'fam' else v) for k, v in r.items()} for r in rd('eda_correlacions_municipi.csv')]
calib = [{k: f(v, 3) for k, v in r.items()} for r in rd('calibratge_incertesa.csv')]
betany = [{k: f(v, 3) for k, v in r.items()} for r in rd('eda_beta_per_any.csv')]
moran = rd('eda_moran.csv')
mob = json.load(open(os.path.join(S, 'mobilitzacio_diferencial.json')))
erry = rd('error_per_any.csv')
S2 = 'S2 · Swing generals + autonòmiques'
errany = [{'any': int(r['year']), 'S2': f(r[S2]), 'pers': f(r['A · Persistència']), 'G': f(r['G · Simulador actual (β fixes)'])} for r in erry]
bt = [r for r in rd('backtest_detall.csv') if r['model'] == S2]

# errors per municipi (S2)
errmun = {}
for m in NOMS:
    rr = [abs(float(r['err'])) for r in bt if r['mun'] == m and r['err']]
    if rr: errmun[m] = round(st.mean(rr), 2)

# relació generals → municipals: punts (g, y) per família i municipi
punts = []
for r in panel:
    if r['year'] == '2027' or r['fam'] in ('LOC', 'AC', 'ALH'): continue
    y, g = f(r['y']), f(r['g'])
    if y is None or g is None or (y == 0 and g == 0): continue
    punts.append([r['mun'], r['fam'], int(r['year']), g, y])

glob_ = {'cobertura': cob, 'r29': r29, 'matriu': mat, 'correlacions': corr, 'calibratge': calib, 'betaAny': betany,
         'mobilitzacio': mob, 'errorAny': errany, 'errorMun': errmun, 'punts': punts,
         'kpi': {'municipis': len(cob), 'eleccions': sum(c['n'] for c in cob), 'seccions': sum(c['seccions'] for c in cob),
                 'simuladors': len(SIM), 'backtest': mat[0]['n'] if mat else 0, 'mae': mat[0]['mae'] if mat else None,
                 'registresSeccio': len(rd('panel_seccions.csv'))}}

# ---------- municipis amb informe ----------
betam = rd('eda_beta_per_municipi.csv')
munis = []
for p in sorted(glob.glob(os.path.join(R, '_infera/privat/informes/*.json'))):
    inf = json.load(open(p)); m = inf['mun']
    hist = defaultdict(dict)
    for r in panel:
        if r['mun'] != m: continue
        yr = int(r['year'])
        if yr <= 2023 and f(r['y']) is not None: hist[r['fam']][yr] = f(r['y'], 1)
    hist = {k: v for k, v in hist.items() if any(x > 0.5 for x in v.values())}
    seats23 = {r['fam']: int(float(r['seats'])) for r in panel if r['mun'] == m and r['year'] == '2023' and r['seats'] not in ('', None) and float(r['seats']) > 0}
    proj = json.load(open(os.path.join(S, f'projeccio2027_{m}.json')))
    pc = {k: {'pct': v['pct'], 'p10': v['pct_p10'], 'p90': v['pct_p90'], 'reg': v['regidors'], 'r10': v['regidors_p10'],
              'r90': v['regidors_p90'], 'maj': v['prob_majoria'], 'primera': v['prob_primera_forca'],
              'dist': v['distribucio_regidors']} for k, v in proj['candidatures'].items()}
    esc = list(csv.DictReader(open(os.path.join(S, f'escenaris_condicionals_{m}.csv'), encoding='utf-8')))
    beta_loc = {r['fam']: {'beta': f(r['beta'], 2), 'se': f(r['se'], 2), 'n': int(r['n'])} for r in betam if r['mun'] == m}
    beta_glob = {r['fam']: r['beta_sense_constant'] for r in corr}
    mor = defaultdict(dict)
    for r in moran:
        if r['mun'] == m: mor[r['mid'][1:5]][r['fam']] = {'I': f(r['I'], 3), 'p': f(r['p'], 3)}
    err = defaultdict(list)
    for r in bt:
        if r['mun'] == m and r['err']: err[r['fam']].append(abs(float(r['err'])))
    errf = {k: round(st.mean(v), 2) for k, v in err.items()}
    bt_cli = sorted([(int(r['year']), f(r['y'], 1), f(r['yhat'], 1)) for r in bt if r['mun'] == m and r['fam'] == inf['partit']])
    csec = defaultdict(dict)
    for r in rd('eda_correlacions_seccio.csv'):
        if r['mun'] == m: csec[r['mid'][1:5]][r['fam']] = {'t': f(r['transversal'], 2), 'p': f(r['persistencia'], 2), 'l': f(r['longitudinal'], 2), 'n': int(r['n'])}
    c = next(x for x in cob if x['slug'] == m)
    r29m = next((x for x in r29 if x['slug'] == SLUG29.get(m, m)), None)
    gen = {}
    for r in panel:
        if r['mun'] == m and r['year'] == '2027' and f(r['g']): gen[r['fam']] = f(r['g'], 1)
    real23 = hist.get(inf['partit'], {}).get(2023)
    if inf['pas'] and inf['pas'][0][0] == '2023 real':
        inf['pas'][0][1] = real23; inf['pas'][0][2] = seats23.get(inf['partit'], inf['pas'][0][2])
    elif real23 is not None:
        inf['pas'].insert(0, ['2023 real', real23, seats23.get(inf['partit'], 0)])
    munis.append({**inf, 'historia': hist, 'ple2023': seats23, 'model': {'participacio': proj['participacio'], 'cand': pc,
                  'escenaris': esc}, 'betaLocal': beta_loc, 'betaGlobal': beta_glob, 'moran': mor, 'errorFam': errf,
                  'backtest': bt_cli, 'participacioHist': c['participacio'], 'r29': r29m, 'generals29n': gen,
                  'seccions': c['seccions'], 'corrSeccio': csec, 'informe': os.path.exists(os.path.join(R, '_infera/privat', inf['slug'], 'informe.json'))})

# bases del motor S2 per municipi (fila 2027 del panel): per als laboratoris del panell
bases = {}
for m in NOMS:
    rr = [r for r in panel if r['mun'] == m and r['year'] == '2027']
    if not rr or not os.path.exists(os.path.join(S, f'projeccio2027_{m}.json')): continue
    e = json.load(open(os.path.join(R, f'_dades-electorals/municipis/{m}/eleccions.json')))['eleccions']
    m23 = next(x for x in e if x['id'] == 'M20231')
    of = json.load(open(os.path.join(S, f'projeccio2027_{m}.json')))['oferta2027']
    bases[m] = {'fams': [{'fam': r['fam'], 'm_prev': f(r['m_prev'], 4) or 0, 'g': f(r['g'], 4) or 0, 'gn': f(r['gn'], 4) or 0, 'a': f(r['a'], 4) or 0, 'ran': bool(of.get(r['fam'], False))} for r in rr],
                'gn': {r['fam']: f(r['gn'], 4) or 0 for r in rr}, 'loc': f(rr[0]['oth_prev'], 4), 'blank': f(rr[0]['blank_prev'], 4),
                'nullRate': m23['nuls'] / m23['votants'], 'census': int(rr[0]['cens']), 'bloc': True,
                'turnoutModel': json.load(open(os.path.join(S, f'projeccio2027_{m}.json')))['participacio']['central']}
# llistes locals una a una (other_lists_prev del panel del motor): cada una pot treure regidor
import sys, subprocess
oth = json.loads(subprocess.run([sys.executable, '-c', "import json;from model.panel import build;P=build(include_target='M20271');t=P[P.mid=='M20271'].groupby('mun').first();print(json.dumps({m:[float(x) for x in (r.other_lists_prev or [])] for m,r in t.iterrows()}))"],
                                cwd=os.path.join(R, '_model'), capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
for m in bases: bases[m]['others'] = [round(x, 4) for x in oth.get(m, [])]
# participació T1 del motor sense arrodonir (la mobilització diferencial s'hi refereix)
t1 = json.loads(subprocess.run([sys.executable, '-c', "import json;from model import turnout as TO;T=TO.table();tr=T[T.y.notna()];k=float(((tr.g-tr.gn)*(tr.y-tr.prev)).sum()/((tr.g-tr.gn)**2).sum());t=T[T.mid=='M20271'];print(json.dumps({r.mun:float(r.prev+k*(r.g-r.gn)) for r in t.itertuples()}))"],
                               cwd=os.path.join(R, '_model'), capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
for m in bases:
    if m in t1: bases[m]['turnoutModel'] = t1[m]
os.makedirs(os.path.join(R, '_infera/src/informes'), exist_ok=True)
json.dump(bases, open(os.path.join(R, '_infera/src/informes/bases.json'), 'w'), ensure_ascii=False)
out = {'generat': __import__('datetime').date.today().isoformat(), 'global': glob_, 'municipis': munis}
os.makedirs(os.path.join(R, '_infera/src'), exist_ok=True)
json.dump(out, open(os.path.join(R, '_infera/src/data.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('data.json', os.path.getsize(os.path.join(R, '_infera/src/data.json')) // 1024, 'KB ·', [m['slug'] for m in munis])
