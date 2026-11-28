"""Recol·lector de dades electorals públiques d'un municipi de Catalunya · Think O'Clock

Font: Dades Obertes de Catalunya (Generalitat, Subdirecció General de Processos Electorals):
  - «Processos electorals - Vots»          https://analisi.transparenciacatalunya.cat/d/ntc4-rnwr
  - «Processos electorals - Participació»  https://analisi.transparenciacatalunya.cat/d/irrv-2mfc
Totes les convocatòries des de 1977 (municipals, Congrés, Parlament, europees...), per municipi, secció i mesa.

Ús:   python collect.py "Nom del municipi"
Desa a _dades-electorals/municipis/<slug>/:
  eleccions.json   resultats a nivell de municipi per a cada convocatòria
  seccions.json    resultats per secció censal (districte-secció) per a cada convocatòria
  fonts.json       metadades dels conjunts de dades i data d'actualització
  INFORME.md       inventari llegible, comprovacions de coherència i llista de sigles per fer equivalències
"""
import csv, io, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from collections import defaultdict

BASE = 'https://analisi.transparenciacatalunya.cat'
DS = {'vots': 'ntc4-rnwr', 'participacio': 'irrv-2mfc'}
UA = {'User-Agent': 'ThinkOClock-dades-electorals/2.0'}
TYPES = {'M': 'Municipals', 'G': 'Congrés', 'A': 'Parlament de Catalunya', 'E': 'Parlament Europeu', 'S': 'Senat', 'R': 'Referèndum', 'C': 'Consells comarcals'}
SKIP_TYPES = {'S', 'R'}  # Senat (llistes obertes) i referèndums (sense candidatures)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
        return r.read()


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def fetch(ds, name):
    rows, off = [], 0
    esc = name.replace("'", "''")
    while True:
        q = urllib.parse.urlencode({'$where': f"upper(territori_nom)=upper('{esc}')", '$limit': 50000, '$offset': off, '$order': ':id'})
        chunk = list(csv.DictReader(io.StringIO(get(f'{BASE}/resource/{ds}.csv?{q}').decode('utf-8'))))
        rows += chunk
        off += 50000
        if len(chunk) < 50000:
            return rows


def num(x):
    try:
        return int(float(x))
    except (TypeError, ValueError):
        return None


def main():
    name = sys.argv[1].strip()
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'municipis', slug(name))
    os.makedirs(out, exist_ok=True)
    meta = {k: json.loads(get(f'{BASE}/api/views/{v}.json')) for k, v in DS.items()}
    vots, part = fetch(DS['vots'], name), fetch(DS['participacio'], name)
    if not vots:
        raise SystemExit(f'Cap resultat per a «{name}». Comproveu el nom exacte del municipi (p. ex. «Sant Boi de Llobregat»).')
    codi = vots[0].get('territori_codi')

    def sec_key(r, f):
        return f"{(r.get('districte') or '').zfill(2)}-{(r.get(f) or '').zfill(3)}"

    E = {}
    seccions = defaultdict(lambda: defaultdict(lambda: {'vots': defaultdict(int)}))
    for r in part:
        t = r['id_eleccio'][:1]
        if t in SKIP_TYPES:
            continue
        lvl = r['nom_nivell_territorial'].lower()
        d = {k: num(r.get(k)) for k in ('cens_electoral', 'votants', 'vots_nuls', 'vots_blancs', 'vots_candidatures', 'vots_valids')}
        if lvl == 'municipi':
            E.setdefault(r['id_eleccio'], {'id': r['id_eleccio'], 'nom': r['nom_eleccio'], 'tipus': TYPES.get(t, t), 'any': int(r['id_eleccio'][1:5]), 'candidatures': {}}).update(
                cens=d['cens_electoral'], votants=d['votants'], nuls=d['vots_nuls'], blancs=d['vots_blancs'], valids=d['vots_valids'], escons_total=num(r.get('escons')))
        elif lvl == 'secció':
            seccions[r['id_eleccio']][sec_key(r, 'seccio')].update(cens=d['cens_electoral'], votants=d['votants'], nuls=d['vots_nuls'], blancs=d['vots_blancs'])
    for r in vots:
        t = r['id_eleccio'][:1]
        if t in SKIP_TYPES:
            continue
        lvl = r['nom_nivell_territorial'].lower()
        v = num(r.get('vots')) or 0
        sig = (r.get('candidatura_sigles') or r.get('candidatura_denominacio') or '?').strip()
        if lvl == 'municipi':
            e = E.setdefault(r['id_eleccio'], {'id': r['id_eleccio'], 'nom': r['nom_eleccio'], 'tipus': TYPES.get(t, t), 'any': int(r['id_eleccio'][1:5]), 'candidatures': {}})
            c = e['candidatures'].setdefault(sig, {'sigles': sig, 'nom': (r.get('candidatura_denominacio') or '').strip(), 'agrupacio': (r.get('agrupacio_sigles') or '').strip(), 'vots': 0, 'escons': None})
            c['vots'] += v
            if num(r.get('escons')) is not None and t == 'M':
                c['escons'] = num(r.get('escons'))
        elif lvl == 'secció':
            seccions[r['id_eleccio']][sec_key(r, 'secci_')]['vots'][sig] += v

    # comprovacions de coherència
    avisos = []
    for e in E.values():
        e['candidatures'] = sorted(e['candidatures'].values(), key=lambda c: -c['vots'])
        suma = sum(c['vots'] for c in e['candidatures'])
        if e.get('valids') is not None and e.get('blancs') is not None and suma + e['blancs'] != e['valids']:
            e['avis'] = f"La suma de candidatures + blancs ({suma + e['blancs']}) no coincideix amb els vàlids ({e['valids']})."
            avisos.append(f"{e['nom']}: {e['avis']}")
        if e['tipus'] == 'Municipals':
            seats = sum(c['escons'] or 0 for c in e['candidatures'])
            e['escons_assignats'] = seats
        secs = seccions.get(e['id'], {})
        e['seccions'] = len(secs)
        if secs:
            sv = sum(sum(s['vots'].values()) for s in secs.values())
            if abs(sv - suma) > max(5, 0.002 * suma):
                avisos.append(f"{e['nom']}: la suma per seccions ({sv}) difereix del total municipal ({suma}).")
    eleccions = sorted(E.values(), key=lambda e: (e['any'], e['id']))
    json.dump({'municipi': name, 'codi': codi, 'font': f'{BASE}/d/{DS["vots"]} i {BASE}/d/{DS["participacio"]}', 'eleccions': eleccions},
              open(os.path.join(out, 'eleccions.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump({eid: {k: {**v, 'vots': dict(v['vots'])} for k, v in sorted(s.items())} for eid, s in seccions.items()},
              open(os.path.join(out, 'seccions.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump({k: {'id': DS[k], 'nom': m.get('name'), 'actualitzat': m.get('rowsUpdatedAt'), 'columnes': [c.get('fieldName') for c in m.get('columns', [])]} for k, m in meta.items()},
              open(os.path.join(out, 'fonts.json'), 'w'), ensure_ascii=False, indent=1)

    # informe llegible
    L = [f'# Dossier de dades electorals · {name}', '',
         f'Codi de municipi: `{codi}` · Font: Dades Obertes de Catalunya (Generalitat), conjunts `ntc4-rnwr` (vots) i `irrv-2mfc` (participació).',
         'Generat automàticament per Think O\'Clock. Dades oficials agregades; no permeten deduir comportaments individuals.', '',
         '## Convocatòries disponibles', '', '| Convocatòria | Cens | Particip. | Vàlids | 1a força | 2a força | Seccions |', '|---|---:|---:|---:|---|---|---:|']
    for e in eleccions:
        c = e['candidatures']
        p = f"{100 * e['votants'] / e['cens']:.1f}%".replace('.', ',') if e.get('cens') and e.get('votants') else '–'
        f1 = f"{c[0]['sigles']} {100 * c[0]['vots'] / e['valids']:.1f}%".replace('.', ',') if c and e.get('valids') else '–'
        f2 = f"{c[1]['sigles']} {100 * c[1]['vots'] / e['valids']:.1f}%".replace('.', ',') if len(c) > 1 and e.get('valids') else '–'
        L.append(f"| {e['nom']} | {e.get('cens') or '–'} | {p} | {e.get('valids') or '–'} | {f1} | {f2} | {e['seccions']} |")
    L += ['', '## Plens municipals', '']
    for e in [x for x in eleccions if x['tipus'] == 'Municipals']:
        L.append(f"- **{e['any']}** ({e.get('escons_assignats', '?')} regidors): " + ', '.join(f"{c['sigles']} {c['escons']}" for c in e['candidatures'] if c['escons']))
    L += ['', '## Comprovacions de coherència', '']
    L += [f'- {a}' for a in avisos] or ['- Totes les convocatòries quadren (candidatures + blancs = vàlids; seccions = municipi).']
    L += ['', '## Sigles per elecció (per definir equivalències entre espais polítics)', '',
          'Cal agrupar-les en espais (p. ex. CiU → JxCat → Junts) i documentar-ho abans de construir sèries.', '']
    for e in [x for x in eleccions if x['any'] >= 2011 and x['tipus'] in ('Municipals', 'Congrés', 'Parlament de Catalunya')]:
        L.append(f"- **{e['nom']}**: " + ' · '.join(f"{c['sigles']} ({c['vots']})" for c in e['candidatures'][:14]))
    L += ['', '## Dades que aquest agent NO recull (cal demanar-les o obtenir-les a part)', '',
          '- Geometries oficials de les seccions censals (ICGC / INE) i canvis de límits entre convocatòries.',
          '- Resultats de convocatòries posteriors a la darrera actualització del conjunt de dades (p. ex. la nit electoral).',
          '- Dades sociodemogràfiques per secció (renda: Atles de distribució de renda de l\'INE; padró: Idescat/INE).',
          '- Enquestes, documents interns i hipòtesis de l\'equip.']
    open(os.path.join(out, 'INFORME.md'), 'w').write('\n'.join(L) + '\n')
    for f in ('vots.csv', 'participacio.csv', 'informe.json', 'meta_vots.json', 'meta_participacio.json'):
        p = os.path.join(out, f)
        if os.path.exists(p):
            os.remove(p)
    print(f'{name}: {len(eleccions)} convocatòries, {sum(len(s) for s in seccions.values())} registres de secció, {len(avisos)} avisos')


if __name__ == '__main__':
    main()
