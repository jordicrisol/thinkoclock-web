"""Geometries oficials de les seccions censals d'un municipi.

Ús: python geometries.py <slug-del-municipi>   (el dossier electoral ja ha d'existir)

Fonts, per ordre:
  1. INE · OGC API Features (GeoJSON en WGS84). Una col·lecció per any.
  2. ICGC/Idescat · servei de descàrrega ATOM INSPIRE (Shapefile, EPSG:25831). Es fa servir si l'INE no té l'any.

Desa a municipis/<slug>/geometries/:
  seccions_<any>.geojson   una capa per any (propietat `seccio` = districte-secció, p. ex. 01-003)
  INFORME.md               què s'ha trobat, d'on surt i si quadra amb les seccions dels resultats
"""
import io, json, os, re, sys, urllib.parse, urllib.request, zipfile

INE = 'https://www.ine.es/geoserver/ogc/features/v1'
ICGC_ATOM = 'https://geoserveis.ide.cat/servei/catalunya/inspire-unitats-estadistiques-seccions-censals/atom/inspire-unitats-estadistiques-seccions-censals.atom.xml'
YEARS = [2023, 2024, 2026]  # convocatòries amb resultats per secció al producte i el 29N
log = []


def get(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': 'thinkoclock-dades-electorals/1.0', 'Accept': '*/*'})
    print('GET', url[:200], flush=True)
    with urllib.request.urlopen(req, timeout=60) as r:
        b = r.read()
    return b if binary else b.decode('utf-8', 'replace')


def norm(props, codi):
    """Retorna 'DD-SSS' si la secció és del municipi, si no None. Accepta CUSEC (10 xifres) o camps separats."""
    p = {k.upper(): v for k, v in props.items()}
    cusec = str(p.get('CUSEC') or p.get('MUNDISSEC') or p.get('CODI_SECCIO') or '')
    if re.fullmatch(r'\d{10}', cusec):
        return f'{cusec[5:7]}-{cusec[7:]}' if cusec[:5] == codi else None
    if re.fullmatch(r'\d{11}', cusec):  # codi municipal català de 6 xifres + districte + secció
        return f'{cusec[6:8]}-{cusec[8:]}' if cusec[:5] == codi else None
    mun = str(p.get('CUMUN') or p.get('MUNICIPI') or p.get('CODIMUNI') or '')
    if mun[:5] != codi:
        return None
    d, s = str(p.get('CDIS') or p.get('DISTRICTE') or ''), str(p.get('CSEC') or p.get('SECCIO') or '')
    return f'{int(d):02d}-{int(s):03d}' if d.isdigit() and s.isdigit() else None


def ine(codi):
    found = {}
    try:
        cols = json.loads(get(f'{INE}/collections?f=application%2Fjson'))['collections']
    except Exception as e:
        log.append(f'- INE: no s\'ha pogut llegir la llista de col·leccions ({e}).'); return found
    log.append('- INE, col·leccions disponibles: ' + ', '.join(f"`{c['id']}` ({c.get('title', '')})" for c in cols))
    for c in cols:
        m = re.search(r'(20\d\d)', c.get('title', '') + ' ' + c['id'])
        if not m or int(m.group(1)) not in YEARS or 'Censo_Poblacion' in c['id']:
            continue
        year = int(m.group(1))
        base = f"{INE}/collections/{urllib.parse.quote(c['id'], safe=':')}/items?f=application%2Fgeo%2Bjson&limit=1000"
        for q in (f'&CUMUN={codi}', f"&filter={urllib.parse.quote(f'CUMUN=' + chr(39) + codi + chr(39))}&filter-lang=cql-text"):
            try:
                fc = json.loads(get(base + q))
            except Exception as e:
                log.append(f'- INE {year}: error amb el filtre `{q}` ({e}).'); continue
            feats = [(norm(f.get('properties', {}), codi), f) for f in fc.get('features', [])]
            feats = [(k, f) for k, f in feats if k]
            if feats:
                found[year] = ('INE · OGC API Features, col·lecció ' + c['id'], feats); break
        log.append(f'- INE {year}: {len(found[year][1]) if year in found else 0} seccions.')
    return found


def icgc(codi, missing):
    found = {}
    try:
        atom = get(ICGC_ATOM)
    except Exception as e:
        log.append(f'- ICGC: no s\'ha pogut llegir el servei ATOM ({e}).'); return found
    links = sorted(set(re.findall(r'href="([^"]+\.zip)"', atom)))
    log.append(f'- ICGC ATOM: {len(links)} fitxers ZIP. ' + ' · '.join(links[:30]))
    try:
        import shapefile
        from pyproj import Transformer
    except ImportError:
        log.append('- ICGC: falten pyshp/pyproj; no es converteix.'); return found
    for year in missing:
        cand = [u for u in links if str(year) in u.rsplit('/', 1)[-1]]
        for url in cand[:2]:
            try:
                z = zipfile.ZipFile(io.BytesIO(get(url, binary=True)))
                shp = [n for n in z.namelist() if n.lower().endswith('.shp')]
                if not shp: continue
                stem = shp[0][:-4]
                r = shapefile.Reader(shp=io.BytesIO(z.read(stem + '.shp')), dbf=io.BytesIO(z.read(stem + '.dbf')), shx=io.BytesIO(z.read(stem + '.shx')))
                prj = z.read(stem + '.prj').decode('latin-1') if stem + '.prj' in z.namelist() else ''
                epsg = 'EPSG:25830' if 'zone_30' in prj.lower() or 'utm_zone_30' in prj.lower() else 'EPSG:25831'
                tr = Transformer.from_crs(epsg, 'EPSG:4326', always_xy=True)
                feats = []
                for sr in r.iterShapeRecords():
                    k = norm(sr.record.as_dict(), codi)
                    if not k: continue
                    g = sr.shape.__geo_interface__
                    def conv(c):
                        return [conv(x) for x in c] if isinstance(c[0], (list, tuple)) else list(tr.transform(c[0], c[1]))
                    feats.append((k, {'type': 'Feature', 'properties': {}, 'geometry': {'type': g['type'], 'coordinates': conv(g['coordinates'])}}))
                if feats:
                    found[year] = (f'ICGC/Idescat · {url} ({epsg} → WGS84)', feats); break
            except Exception as e:
                log.append(f'- ICGC {year}: error amb {url} ({e}).')
        log.append(f'- ICGC {year}: {len(found[year][1]) if year in found else 0} seccions.')
    return found


def rnd(c):
    return [rnd(x) for x in c] if isinstance(c, list) and c and isinstance(c[0], list) else [round(c[0], 6), round(c[1], 6)]


def main():
    slug = sys.argv[1].strip()
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'municipis', slug)
    codi = json.load(open(os.path.join(d, 'eleccions.json')))['codi'][:5]
    seccions = json.load(open(os.path.join(d, 'seccions.json')))
    out = os.path.join(d, 'geometries'); os.makedirs(out, exist_ok=True)
    found = ine(codi)
    found.update(icgc(codi, [y for y in YEARS if y not in found]))
    rep = [f'# Geometries de les seccions censals · {slug}', '', f'Codi INE del municipi: `{codi}`. Coordenades WGS84 (EPSG:4326), 6 decimals.', '', '## Capes desades', '',
           '| Any | Seccions | Font |', '|---|---|---|']
    for year in sorted(found):
        src, feats = found[year]
        fc = {'type': 'FeatureCollection', 'name': f'seccions_{slug}_{year}', 'source': src, 'features': [
            {'type': 'Feature', 'properties': {'seccio': k}, 'geometry': {'type': f['geometry']['type'], 'coordinates': rnd(f['geometry']['coordinates'])}} for k, f in sorted(feats, key=lambda x: x[0])]}
        json.dump(fc, open(os.path.join(out, f'seccions_{year}.geojson'), 'w'), separators=(',', ':'))
        rep.append(f'| {year} | {len(feats)} | {src} |')
    rep += ['', '## Coincidència amb les seccions dels resultats electorals', '']
    for eid, secs in sorted(seccions.items()):
        y = int(eid[1:5]); layer = found.get(y)
        if not layer: continue
        a, b = set(secs), {k for k, _ in layer[1]}
        rep.append(f"- {eid} amb la capa {y}: {'quadra (' + str(len(a)) + ' seccions)' if a == b else 'NO quadra · només resultats: ' + ', '.join(sorted(a - b)) + ' · només capa: ' + ', '.join(sorted(b - a))}")
    rep += ['', '## Registre', ''] + log
    open(os.path.join(out, 'INFORME.md'), 'w').write('\n'.join(rep) + '\n')
    print('\n'.join(rep))


if __name__ == '__main__':
    main()
