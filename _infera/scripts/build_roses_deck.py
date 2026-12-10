# Empaqueta la presentació definitiva de Roses (privat/roses/deck) perquè l'informe en línia en sigui una còpia exacta:
# diapositives HTML, deck.css i logotips (inserits com a data URI). Les notes del ponent es guarden a part.
import json, os, re, base64
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '..')); P = os.path.join(R, 'privat/roses')
deck = json.load(open(os.path.join(P, 'deck/deck.json')))
def uri(f, mime): return f'data:{mime};base64,' + base64.b64encode(open(os.path.join(P, 'img', f), 'rb').read()).decode()
BLOB = {'dfb1ec875f11a3b5c21acf67de98d28c': uri('som_logo_blanc.png', 'image/png'), 'ebabef54ace98e7f7aad2071dd207f83': uri('erc_2025.svg', 'image/svg+xml'),
        'e141cdfd804be1c301c4e9db3149dfdd': uri('som_logo_full.png', 'image/png')}
slides = {}
for sid in deck['order']:
    h = open(os.path.join(P, 'deck/slides', f'{sid}.html')).read()
    notes = re.search(r'<aside>(.*?)</aside>', h, re.S); h = re.sub(r'<aside>.*?</aside>', '', h, flags=re.S)
    h = re.sub(r'/_blob/([a-f0-9]{32})', lambda m: BLOB[m.group(1)], h)
    slides[sid] = {'html': h.strip(), 'notes': notes.group(1).strip() if notes else ''}
out = {'order': deck['order'], 'sections': deck['sections'], 'css': open(os.path.join(P, 'deck/deck.css')).read(), 'slides': slides, 'logo': BLOB['e141cdfd804be1c301c4e9db3149dfdd']}
os.makedirs(os.path.join(R, 'src/informes'), exist_ok=True)
json.dump(out, open(os.path.join(R, 'src/informes/roses-deck.json'), 'w'), ensure_ascii=False)
print(len(slides), os.path.getsize(os.path.join(R, 'src/informes/roses-deck.json')) // 1024, 'KB')
