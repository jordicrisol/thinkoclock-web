"""Recol·lector de dades electorals públiques d'un municipi de Catalunya.
Fonts: Dades Obertes de Catalunya (Generalitat), conjunts «Processos electorals - Vots» (ntc4-rnwr)
i «Processos electorals - Participació» (irrv-2mfc), amb totes les convocatòries des de 1977.
Ús: python collect.py "Nom del municipi" [codi]
Desa: metadades, CSV en brut i un resum JSON a _dades-electorals/municipis/<slug>/."""
import csv, io, json, os, re, sys, unicodedata, urllib.parse, urllib.request
BASE = 'https://analisi.transparenciacatalunya.cat'
DATASETS = {'vots': 'ntc4-rnwr', 'participacio': 'irrv-2mfc'}
UA = {'User-Agent': 'ThinkOClock-dades-electorals/1.0'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def main():
    name = sys.argv[1].strip()
    out = os.path.join(os.path.dirname(__file__), '..', 'municipis', slug(name))
    os.makedirs(out, exist_ok=True)
    report = {'municipi': name, 'fonts': {}, 'avisos': []}
    for key, ds in DATASETS.items():
        meta = json.loads(get(f'{BASE}/api/views/{ds}.json'))
        cols = [{'fieldName': c.get('fieldName'), 'name': c.get('name'), 'description': c.get('description', '')} for c in meta.get('columns', [])]
        json.dump({'id': ds, 'name': meta.get('name'), 'description': meta.get('description'), 'rowsUpdatedAt': meta.get('rowsUpdatedAt'), 'columns': cols},
                  open(os.path.join(out, f'meta_{key}.json'), 'w'), ensure_ascii=False, indent=1)
        fields = [c['fieldName'] for c in cols if c['fieldName']]
        terr = next((f for f in fields if f == 'territori_nom'), None)
        if not terr:
            report['avisos'].append(f'{key}: no es troba el camp territori_nom'); continue
        rows, off = [], 0
        while True:
            q = urllib.parse.urlencode({'$where': f"upper({terr})=upper('{name.replace(chr(39), chr(39)*2)}')", '$limit': 50000, '$offset': off, '$order': ':id'})
            chunk = list(csv.DictReader(io.StringIO(get(f'{BASE}/resource/{ds}.csv?{q}').decode('utf-8'))))
            rows += chunk; off += 50000
            if len(chunk) < 50000: break
        if rows:
            with open(os.path.join(out, f'{key}.csv'), 'w', newline='') as f:
                w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
        levels = sorted({r.get('nom_nivell_territorial', '') for r in rows})
        elections = sorted({(r.get('id_eleccio', ''), r.get('nom_eleccio', '')) for r in rows})
        report['fonts'][key] = {'dataset': f'{BASE}/d/{ds}', 'files': len(rows), 'nivells': levels, 'eleccions': [{'id': a, 'nom': b} for a, b in elections]}
    json.dump(report, open(os.path.join(out, 'informe.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: (v if k != 'fonts' else {kk: vv['files'] for kk, vv in v.items()}) for k, v in report.items()}, ensure_ascii=False))

if __name__ == '__main__':
    main()
