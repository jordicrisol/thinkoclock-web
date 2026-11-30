"""Importa el dossier de l'agent de dades (_dades-electorals/municipis/roses) al producte.
Genera src/data/official.json (resultats per municipi), src/data/sections.json (per secció, 2019-2024)
i src/data/geo-seccions.json (capa INE 2024).
Totes les convocatòries surten de la Generalitat (sense vot exterior), també les generals 2023: base del model."""
import json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, '..', '..', '_dades-electorals', 'municipis', 'reus')
FAM = {
  'PSC': 'PSC', 'PSC-CP': 'PSC', 'PSC - CP': 'PSC',
  'ERC-AM': 'ERC', 'ERC - AM': 'ERC', 'ERC-MES-MDC': 'ERC', 'ERC-Cat Sí': 'ERC', 'ERC-SOBIRAN': 'ERC', 'ERC-SOBIRANISTES': 'ERC', 'ERC': 'ERC', 'ERC-ARA REPÚBL': 'ERC',
  'CiU': 'JUN', 'DL': 'JUN', 'CDC': 'JUN', 'JxCat-JUNTS': 'JUN', 'JxCAT-JUNTS': 'JUN', 'JxCAT - JUNTS': 'JUN', 'CM': 'JUN', 'JxCat': 'JUN', 'CAT-JUNTS+': 'JUN',
  'A': 'ARA', 'ARA PL': 'ARA', 'AReus': 'ARA',
  'EN COMÚ': 'COM', 'ECP': 'COM', 'ECP-GUANYEM': 'COM', 'ECP-PEC': 'COM', 'COMUNS SUMAR': 'COM', 'SUMAR - ECP': 'COM', 'CatSíqueesPot': 'COM', 'CatComú-Podem': 'COM',
  'ECP -ECG': 'COM', 'RECP-C': 'COM', 'PODEMOS': 'COM', 'ICV-EUiA-E': 'COM',
  'PP': 'PP', 'VOX': 'VOX', "C's": 'CS', 'Cs': 'CS', 'CS': 'CS',
  'CUP-PR': 'CUP', 'CUP-G': 'CUP', 'CUP - DT': 'CUP', 'CUP': 'CUP', 'CUP-PA': 'CUP', 'CUP-AMUNT': 'CUP',
  'ALIANÇA.CAT': 'AC',
  'ReM-somMEScat': 'LOC', 'EVR': 'LOC', 'VALENTS': 'LOC', 'PRIMÀRIES': 'LOC', 'DNR': 'LOC', 'MR-AO-E': 'LOC', 'Llista Unit': 'LOC', 'CORI': 'LOC',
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
    return r.replace('Cup', 'CUP').replace('Erc', 'ERC').replace('Psc', 'PSC')
NOTES = {
  'M2015': "Ple de 27. CiU 7, CUP 6, Cs 4, PSC 4, ERC-MES 2, PP 2, Ara Reus 2. Denoureus, Movem Reus i Llista Unitària van a llistes locals.",
  'M2019': "Ple de 27. Junts per Reus (JxCat-JUNTS) 7, ERC 6, PSC 6, Cs 3, CUP-Amunt 3, Ara Reus 2. Entre Veïns, Primàries i dCIDE van a llistes locals o Altres.",
  'M2023': "Ple de 27: PSC 8 (Sandra Guaita, alcaldessa), ERC 5, Junts per Reus - Compromís Municipal 5, Vox 3, Ara Reus - Ara Pacte Local 2, PP 2, CUP-Amunt 2. Sense regidors: Reus en Moviment, Reus En Comú Podem, Entre Veïns, Valents i Cs. Govern: PSC + ERC + Ara Reus (15 de 27).",
  'G2023': "Generalitat (sense vot exterior). L'escrutini provisional de l'Interior del 29N tampoc l'inclou al municipi.",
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

# Geometries: capa INE de l'1 de gener de 2024 (66 seccions habitades, les mateixes de 2019 a 2024; les zones XX-000 no tenen electors).
G = json.load(open(os.path.join(D, 'geometries', 'seccions_2024.geojson')))
for f in G['features']:
    f['geometry']['coordinates'] = json.loads(json.dumps(f['geometry']['coordinates']), parse_float=lambda x: round(float(x), 5))
json.dump({'source': G['source'], 'features': [{'s': f['properties']['seccio'], 'g': f['geometry']} for f in G['features']]},
          open(os.path.join(ROOT, '..', 'src', 'data', 'geo-seccions.json'), 'w'), separators=(',', ':'))
print('geometries:', len(G['features']))
