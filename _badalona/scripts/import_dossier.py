"""Importa el dossier de l'agent de dades (_dades-electorals/municipis/badalona) al producte.
Genera src/data/official.json (resultats per municipi), src/data/sections.json (per secció, 2019-2024)
i src/data/geo-seccions.json (capa INE 2024).
Totes les convocatòries surten de la Generalitat (sense vot exterior), també les generals 2023: base del model."""
import json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, '..', '..', '_dades-electorals', 'municipis', 'badalona')
FAM = {
  'PSC': 'PSC', 'PSC-CP': 'PSC',
  'ERC-AM': 'ERC', 'ERC-A-MES-AM': 'ERC', 'ERC-Cat Sí': 'ERC', 'ERC-SOBIRAN': 'ERC', 'ERC-SOBIRANISTES': 'ERC', 'ERC': 'ERC', 'ERC-ARA REPÚBL': 'ERC',
  'GBeC - ERC - Avancem - MES - AM': 'GER',
  'BADALONA EN COMÚ-PA': 'GBE', 'GBeC-MCat': 'GBE',
  'ICV-EUA-EP-E': 'COM', 'BComúP-ECG': 'COM', 'BComúP-C': 'COM',
  'EN COMÚ': 'COM', 'ECP': 'COM', 'ECP-GUANYEM': 'COM', 'ECP-PEC': 'COM', 'COMUNS SUMAR': 'COM', 'SUMAR - ECP': 'COM', 'CatSíqueesPot': 'COM', 'CatComú-Podem': 'COM',
  'CiU': 'JUN', 'DL': 'JUN', 'CDC': 'JUN', 'JxCAT-JUNTS': 'JUN', 'JxCAT - JUNTS': 'JUN', 'CM': 'JUN', 'JxCat': 'JUN', 'CAT-JUNTS+': 'JUN', 'JUNTSxCAT': 'JUN',
  'PP': 'PP', 'VOX': 'VOX', "C's": 'CS', 'Cs': 'CS', 'CS': 'CS',
  'CUP-PR': 'CUP', 'CUP-G': 'CUP', 'CUP - DT': 'CUP', 'CUP': 'CUP',
  'ALIANÇA.CAT': 'AC',
  'VALENTS': 'LOC', 'BDN+-ARA PL': 'LOC', 'FNC': 'LOC', 'TEB': 'LOC', 'A.G.T.': 'LOC', 'FEM B, PMB': 'LOC', 'RED': 'LOC', 'LLEI': 'LOC',
}
SEL = {'M20151': ('M2015', 'municipal', '2015-05-24', 'Municipals 2015'), 'G20151': ('G2015', 'general', '2015-12-20', 'Generals 20D 2015'),
       'G20161': ('G2016', 'general', '2016-06-26', 'Generals 26J 2016'), 'G20191': ('G2019A', 'general', '2019-04-28', 'Generals 28A 2019'),
       'M20191': ('M2019', 'municipal', '2019-05-26', 'Municipals 2019'), 'G20192': ('G2019N', 'general', '2019-11-10', 'Generals 10N 2019'),
       'G20231': ('G2023', 'general', '2023-07-23', 'Generals 23J 2023'),
       'A20211': ('P2021', 'parlament', '2021-02-14', 'Parlament 2021'), 'M20231': ('M2023', 'municipal', '2023-05-28', 'Municipals 2023'),
       'A20241': ('P2024', 'parlament', '2024-05-12', 'Parlament 2024')}
SMALL = {'de', 'la', 'del', 'dels', 'el', 'per', 'i', 'y', 'en', 'contra', 'les'}
FIX = {'Comu': 'Comú', 'Ciudadania': 'Ciudadanía', 'Catalu': 'Catalunya'}
def pretty(n):
    """Els noms de 2019 arriben en majúscules: es passen a format llegible sense tocar acrònims."""
    if not n or n.upper() != n or n in ('VOX',): return n
    out = []
    for i, w in enumerate(n.split(' ')):
        if '(' in w or w == 'VOX': out.append(w); continue
        lw = w.lower()
        if i and lw in SMALL: out.append(lw); continue
        t = '-'.join(x[:1].upper() + x[1:] for x in lw.split('-'))
        t = "D'" + t[2:3].upper() + t[3:] if t.startswith("d'") else t
        out.append(FIX.get(t.rstrip(','), t.rstrip(',')) + (',' if t.endswith(',') else ''))
    r = ' '.join(out).replace('/', ' / ').replace('  ', ' ').replace(' / partido', ' / Partido').replace(' / partit', ' / Partit').replace("D'unitat", "d'Unitat")
    return r.replace('Cup', 'CUP').replace('Erc', 'ERC').replace('Psc', 'PSC').replace('Mes', 'MES')
NOTES = {
  'M2015': "Ple de 27. PP 10, Guanyem Badalona en Comú 5 (Dolors Sabater, alcaldessa amb ERC i ICV-EUiA), PSC 4, ERC 3, CiU 2, ICV-EUiA 2, Cs 1.",
  'M2019': "Ple de 27. PP 11, Guanyem Badalona en Comú - ERC - Avancem - MES 7 (coalició, no es pot separar), PSC 6, Badalona en Comú Podem 2, Junts 1. Àlex Pastor (PSC) alcalde 2019-2020; Albiol 2020-2021; Rubén Guijarro (PSC) 2021-2023.",
  'M2023': "Escrutini definitiu (coincideix amb la premsa i amb la Viquipèdia: PP 50.163). Ple de 27: PP 18 (majoria absoluta d'Albiol), PSC 4, ERC 2 (Àlex Montornès), Badalona en Comú Podem 2, Guanyem 1. Junts - Compromís Municipal (4,8%) queda sota el 5%.",
  'G2023': "Generalitat. Coincideix amb l'Interior per al PSC (40.090), el PP, ERC (9.515), Vox, Junts, la CUP, els nuls (640) i els blancs (824). Sumar: 15.237 (Interior: 15.226).",
}
src = json.load(open(os.path.join(D, 'eleccions.json')))
out, unknown = [], set()
for e in src['eleccions']:
    if e['id'] not in SEL: continue
    i, t, d, l = SEL[e['id']]
    rows = []
    for c in e['candidatures']:
        f = FAM.get(c['sigles'], 'ALT')
        if c['sigles'] not in FAM: unknown.add(c['sigles'])
        r = {'label': pretty(c['nom']) or c['sigles'], 'short': c['sigles'], 'family': f, 'votes': c['vots']}
        if t == 'municipal': r['seats'] = c['escons'] or 0
        rows.append(r)
    out.append({'id': i, 'type': t, 'date': d, 'label': l, 'census': e['cens'], 'voters': e['votants'], 'null': e['nuls'], 'blank': e['blancs'],
                'status': 'official', 'source': "Dades Obertes de Catalunya (Generalitat), conjunts ntc4-rnwr i irrv-2mfc",
                'notes': NOTES.get(i, "Generals: sense vot exterior (CERA), igual que el recompte provisional de l'Interior." if t == 'general' else None), 'rows': rows})
json.dump(out, open(os.path.join(ROOT, '..', 'src', 'data', 'official.json'), 'w'), ensure_ascii=False, indent=1)
S = json.load(open(os.path.join(D, 'seccions.json')))
sec = {}
for eid, key in (('M20191', 'M2019'), ('M20231', 'M2023'), ('G20231', 'G2023'), ('A20241', 'P2024')):
    sec[key] = {}
    for k, v in S[eid].items():
        fv = {}
        for sig, n in v['vots'].items():
            f = FAM.get(sig, 'ALT'); fv[f] = fv.get(f, 0) + n
        sec[key][k] = {'census': v.get('cens'), 'voters': v.get('votants'), 'null': v.get('nuls'), 'blank': v.get('blancs'), 'votes': fv}
json.dump(sec, open(os.path.join(ROOT, '..', 'src', 'data', 'sections.json'), 'w'), separators=(',', ':'))
print(len(out), 'eleccions;', 'sigles sense espai (van a Altres):', sorted(unknown))

# Geometries: capa INE de l'1 de gener de 2024. Quadra amb les 149 seccions de 2023 i 2024; les zones X-000 no tenen electors.
G = json.load(open(os.path.join(D, 'geometries', 'seccions_2024.geojson')))
for f in G['features']:
    f['geometry']['coordinates'] = json.loads(json.dumps(f['geometry']['coordinates']), parse_float=lambda x: round(float(x), 5))
json.dump({'source': G['source'], 'features': [{'s': f['properties']['seccio'], 'g': f['geometry']} for f in G['features']]},
          open(os.path.join(ROOT, '..', 'src', 'data', 'geo-seccions.json'), 'w'), separators=(',', ':'))
ks = {f['properties']['seccio'] for f in G['features']}
print('geometries:', len(G['features']), '· seccions M2023 sense polígon:', sorted(set(S['M20231']) - ks))
