# Empaqueta la presentació definitiva d'un municipi (privat/<slug>/deck: slides, deck.css i imatges) per generar-ne el PDF
# des de l'informe en línia amb les dades publicades. Surt a src/informes/<slug>-pdf.json; build.mjs el xifra a infera/<slug>/pdf.enc.
# Ús: python3 scripts/build_deck_pdf.py viladecans
import json, os, re, sys, base64
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
BLOBS = {'viladecans': {'c6f643289939e67fa87b6269d3e334ef': 'logo_psc_hd.png', '7c186a591f91bc919b7b2044a6a4be14': 'map_pp.png', 'c4163f74e9e7a4cabb115a84196aeaa6': 'map_vox.png',
                        '355989a7e9049603114ad5ad8f44f952': 'map_dpsc.png', '0b6fafc7f40fc45f94bfeb9a45624c9f': 'map_abstj.png', '2a28e1d10c56accc39d0c5da8fcfd587': 'map_renda.png',
                        '346e9f32e0e6c268c4a2c8046a27c04a': 'map_tipus.png', '670d8a21bac9d4c1d5c28a6670a3f6ff': 'map_psc.png'}}
for slug in sys.argv[1:] or ['viladecans']:
    P = os.path.join(R, 'privat', slug, 'deck'); deck = json.load(open(os.path.join(P, 'deck.json')))
    uri = {h: 'data:image/png;base64,' + base64.b64encode(open(os.path.join(P, 'img', f), 'rb').read()).decode() for h, f in BLOBS[slug].items()}
    slides = {}
    for sid in deck['order']:
        h = open(os.path.join(P, 'slides', f'{sid}.html')).read()
        h = re.sub(r'<aside>.*?</aside>', '', h, flags=re.S)
        h = re.sub(r'/_blob/([a-f0-9]{32})', lambda m: uri[m.group(1)], h)
        slides[sid] = h.strip()
    fonts = [f['href'] for f in deck.get('faces', {}).values()]
    out = {'titol': deck['title'], 'order': deck['order'], 'css': open(os.path.join(P, 'deck.css')).read(), 'fonts': fonts, 'slides': slides}
    json.dump(out, open(os.path.join(R, 'src/informes', f'{slug}-pdf.json'), 'w'), ensure_ascii=False)
    print(slug, len(slides), 'diapositives', os.path.getsize(os.path.join(R, 'src/informes', f'{slug}-pdf.json')) // 1024, 'KB')
