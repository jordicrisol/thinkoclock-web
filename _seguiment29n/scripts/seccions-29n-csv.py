# 29N per secció censal a partir del CSV de resultats de tot Catalunya (resultats_29N_seccions_catalunya.csv),
# per als simuladors que no el tenien: escriu src/data/sections-2026.json i geo-seccions-2026.json (seccionat INE 2026).
# Ús: python3 _seguiment29n/scripts/seccions-29n-csv.py <csv> lleida:_lleida2027:25120 reus:_reus2027:43123
import csv, json, sys, os
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
FAM = {'PSC': 'PSC', 'ERC': 'ERC', 'PP': 'PP', 'Vox': 'VOX', 'Junts': 'JUN', 'Front_Ampli': 'COM'}
rows = list(csv.DictReader(open(sys.argv[1], encoding='utf-8-sig'), delimiter=';'))
for arg in sys.argv[2:]:
    mun, src, code = arg.split(':')
    out = {}
    for r in rows:
        if r['cod_municipio'] != code: continue
        s = f"{r['districte']}-{r['seccio']}"; cens = int(r['cens']); val = int(r['vots_valids'])
        votes = {f: int(r['vots_' + k]) for k, f in FAM.items()}
        votes['ALT'] = val - sum(votes.values())  # altres candidatures i blanc (el CSV no els separa)
        voters = round(cens * float(r['participacio_pct'].replace(',', '.')) / 100)
        out[s] = {'census': cens, 'voters': voters, 'null': max(0, voters - val), 'blank': 0, 'votes': votes}
    json.dump({'G2026': out}, open(os.path.join(R, src, 'src/data/sections-2026.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    g = json.load(open(os.path.join(R, f'_dades-electorals/municipis/{mun}/geometries/seccions_2026.geojson')))
    rnd = lambda c: [rnd(x) for x in c] if isinstance(c[0], list) else [round(c[0], 5), round(c[1], 5)]
    feats = [{'s': f['properties']['seccio'], 'g': {'type': f['geometry']['type'], 'coordinates': rnd(f['geometry']['coordinates'])}} for f in g['features']]
    json.dump({'source': 'INE · seccionat censal de 2026', 'features': feats}, open(os.path.join(R, src, 'src/data/geo-seccions-2026.json'), 'w'), separators=(',', ':'))
    gs = {f['s'] for f in feats}
    print(mun, len(out), 'seccions; sense geometria:', sorted(set(out) - gs), '· vots vàlids', sum(sum(x['votes'].values()) for x in out.values()))
