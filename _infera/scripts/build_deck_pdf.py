# Empaqueta la presentació definitiva d'un municipi (privat/<slug>/deck: slides, deck.css i imatges) per generar-ne el PDF
# des de l'informe en línia amb les dades publicades. Surt a src/informes/<slug>-pdf.json; build.mjs el xifra a infera/<slug>/pdf.enc.
# Ús: python3 scripts/build_deck_pdf.py viladecans
import json, os, re, sys, base64
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
BLOBS = {'viladecans': {'c6f643289939e67fa87b6269d3e334ef': 'logo_psc_hd.png', '7c186a591f91bc919b7b2044a6a4be14': 'map_pp.png', 'c4163f74e9e7a4cabb115a84196aeaa6': 'map_vox.png',
                        '355989a7e9049603114ad5ad8f44f952': 'map_dpsc.png', '0b6fafc7f40fc45f94bfeb9a45624c9f': 'map_abstj.png', '2a28e1d10c56accc39d0c5da8fcfd587': 'map_renda.png',
                        '346e9f32e0e6c268c4a2c8046a27c04a': 'map_tipus.png', '670d8a21bac9d4c1d5c28a6670a3f6ff': 'map_psc.png'},
         'granollers': {'d129f620fe160883a2047ccbd3c0ce43': 'map_part.svg', '40f35170b48d61dc604a80232cc3f6f4': 'map_pp.svg', '920dfa1cc24c7811b298ff5e9ccb178e': 'map_vox.svg',
                        'd9642960b51dfd7fad98c6e9092d5145': 'map_ac.svg', '9b9a29e4dcb2421ba8a33cd8e8f7b21b': 'map_psc.svg', '3338cbadefd1a52022ed7fd73cb42780': 'logo_psc_blanc.svg',
                        'f2b6d49c730f44c33e6772a109569838': 'participacio.svg', '3235aeaf9b2b792e1f1e8d16938f946a': 'serie.svg', 'c7795744f1dca84f2ddfb1ed58e592df': 'map_tipus.svg',
                        '07239647001c11784916c457c5cd48e7': 'map_bossa.svg', '7e6c5062b8d065475b0177a5adaddb01': 'logo_psc_blanc.svg', 'e661f933f26599399588f1265fad3a39': 'map_dpsc.svg'},
         'mollet': {'cda79ed82010c1b5c578e3a81693fe88': 'logo-esquerra.svg'}}
MIME = {'png': 'image/png', 'svg': 'image/svg+xml', 'jpg': 'image/jpeg'}
for slug in sys.argv[1:] or ['viladecans']:
    P = os.path.join(R, 'privat', slug, 'deck'); deck = json.load(open(os.path.join(P, 'deck.json')))
    uri = {h: f'data:{MIME[f.rsplit(".", 1)[1]]};base64,' + base64.b64encode(open(os.path.join(P, 'img', f), 'rb').read()).decode() for h, f in BLOBS[slug].items()}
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
