# Fitxes d'hipòtesis (privat/<slug>/model.json) dels municipis traslladats des dels simuladors del 29N a INFERA
# (assaig, sense informe definitiu): Lleida (PSC), Manresa, Reus i Badalona (ERC).
# Les hipòtesis són les dels simuladors (DEFAULT_PARAMS de cada _<municipi>/src/engine/model.ts), traduïdes als tipus del motor únic.
# Ús: python3 scripts/assaig_fitxes.py
import json, os
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
B = json.load(open(os.path.join(R, '_infera/src/informes/bases.json')))
r2 = lambda x: round(x, 2)

def d29(slug):
    d = json.load(open(os.path.join(R, 'dades29n', f'{slug}.json'))); return d, d['votants'] - d['nuls']

def m23(mun, sig):
    el = json.load(open(os.path.join(R, f'_dades-electorals/municipis/{mun}/eleccions.json')))['eleccions']
    e = [x for x in el if x['id'] == 'M20231'][0]
    c = [x for x in e['candidatures'] if x['sigles'].startswith(sig)][0]
    return {'pct': round(100 * c['vots'] / e['valids'], 1), 'regidors': c['escons']}

def podem(slug, pes, cupv=0):
    _, val = d29(slug)
    h = {'id': 'H1', 'nom': "29N: el pes de Podem dins d'ERC + Podem no compta com a vot d'ERC", 'tipus': 'senyal_podem', 'pes': pes, 'queda': 0, 'estat': 'suposit',
         'nota': f"Hipòtesi del simulador: Podem pesa uns {str(pes).replace('.', ',')} punts del resultat d'ERC + Podem.", 'resum': 'pes de Podem fora del senyal d\'ERC',
         'control': {'camp': 'queda', 'min': 0, 'max': 1, 'pas': 0.05, 'etiqueta': "Part del pes de Podem que es queda a ERC"}}
    if cupv:
        h['cup'] = r2(100 * cupv / val)
        h['nota'] += f" També hi descomptem uns {cupv} vots de votants de la CUP, que no es presentava al 29N ({str(h['cup']).replace('.', ',')} punts)."
    return h

def ac_terra(mun):
    a = next(x['a'] for x in B[mun]['fams'] if x['fam'] == 'AC')
    return {'id': 'F2', 'nom': f"Aliança entra al seu resultat del Parlament de 2024 ({str(round(a, 1)).replace('.', ',')}%)", 'tipus': 'nivell', 'candidatura': 'AC', 'objectiu': r2(a),
            'des_de': 'tots', 'estat': 'dada', 'terra': True, 'substituidaPer': 'H3', 'nota': 'Criteri neutre del terra; la hipòtesi H3 el substitueix.'}

def ac(obj, pesos, nota):
    return {'id': 'H3', 'nom': 'Aliança Catalana (pesos per espai)', 'tipus': 'nivell', 'candidatura': 'AC', 'objectiu': obj, 'pesos': pesos, 'pesos_mode': 'vot',
            'estat': 'suposit', 'nota': nota, 'resum': 'Aliança al {objectiu}%', 'control': {'min': 0, 'max': 20, 'pas': 0.5, 'unitat': '%', 'etiqueta': 'Aliança Catalana (% vàlids)'}}

def candidat(id_, nom, cap_a, des_de, punts, nota):
    return {'id': id_, 'nom': f'Efecte {nom}', 'tipus': 'trasvas', 'cap_a': cap_a, 'des_de': des_de, 'punts': punts, 'maxim': 0.5, 'estat': 'suposit', 'nota': nota,
            'resum': f'efecte {nom} +{{punts}}', 'control': {'min': 0, 'max': 6, 'pas': 0.5, 'unitat': 'p.', 'etiqueta': f'Efecte {nom}'}}

def comuns(mun):
    T = B[mun]['turnoutModel']
    M = {'id': 'M', 'nom': 'Mobilització diferencial (ERC i PSC)', 'tipus': 'mobilitzacio', 'elasticitats': {'ERC': -0.2512215524058912, 'PSC': 0.3835653893643934}, 'estat': 'dada',
         'nota': "Per cada punt de participació per sota del model, ERC perd 0,25 punts i el PSC en guanya 0,38 (12 municipis, 1995–2023).",
         'control': {'camp': 'elasticitats.ERC', 'min': -0.6, 'max': 0, 'pas': 0.01, 'etiqueta': "Punts d'ERC per punt de participació"}}
    P = {'id': 'P', 'nom': 'Participació', 'tipus': 'participacio', 'central': round(T), 'banda': 2, 'estat': 'dada',
         'nota': f"Model T1: {str(round(T, 1)).replace('.', ',')}%. El simulador la calculava com una fracció de la del 29N; aquí fem servir el model de participació.",
         'resum': 'participació del {lo}–{hi}%', 'control': {'min': 40, 'max': 70, 'pas': 0.5, 'unitat': '%', 'etiqueta': 'Participació central (% cens)'}}
    return [M, P]

F = {}
# ---------------------------------------------------------------- Lleida · PSC (Fèlix Larrosa)
F['lleida'] = dict(slug='lleida', mun='lleida', partit='PSC', regidors=27, majoria=14, objectiu='seguent', kpi='primera',
    oferta={'PSC': True, 'ERC': True, 'JUN': True, 'COM': True, 'PP': True, 'VOX': True, 'CUP': True}, real2023=m23('lleida', 'PSC'),
    coalicions=[['PSC en solitari', ['PSC']], ['PSC + ERC', ['PSC', 'ERC']], ['PSC + Junts', ['PSC', 'JUN']], ['PSC + ERC + Comuns', ['PSC', 'ERC', 'COM']],
                ['ERC + Junts + Comuns + CUP', ['ERC', 'JUN', 'COM', 'CUP']], ['Junts + PP + Vox + Aliança', ['JUN', 'PP', 'VOX', 'AC']]],
    hipotesis=[podem('lleida', 1.5, 571), ac_terra('lleida'),
        {'id': 'H2', 'nom': 'Vot útil dels Comuns al PSC', 'tipus': 'trasvas', 'cap_a': 'PSC', 'des_de': ['COM'], 'punts': 1.5, 'maxim': 1, 'estat': 'suposit',
         'nota': 'Hipòtesi del simulador: 1,5 punts dels Comuns van al PSC.', 'resum': 'vot útil dels Comuns +{punts}', 'control': {'min': 0, 'max': 4, 'pas': 0.5, 'unitat': 'p.', 'etiqueta': 'Vot útil dels Comuns al PSC'}},
        ac(14, {'JUN': 0.8, 'PP': 0.6, 'ERC': 0.1, 'VOX': 0.1, 'PSC': 0.05, 'CUP': 0.05, 'COM': 0.05}, "Hipòtesi del simulador (30/11): Aliança al 14%, per davant del PP i de Junts, amb vot pres sobretot de Junts i del PP. Al Parlament de 2024 va treure el 6,8%."),
        candidat('H4', 'Larrosa', 'PSC', ['ERC', 'JUN'], 0, "Pendent de l'equip. Pres primer d'ERC i Junts."), *comuns('lleida')],
    passos=[{'label': 'Municipals 2023', 'txt': 'Punt de partida.'}, {'label': 'Model només amb dades (terra)', 'txt': "Tendència de les generals i Aliança al seu resultat del Parlament.", 'ids': ['F2']},
            {'label': "El 29N d'ERC (sense Podem)", 'txt': "Senyal d'ERC al 29N, sense el pes de Podem ni el de la CUP.", 'ids': ['H1']}, {'label': 'Vot útil dels Comuns', 'txt': '+{H2.punts} punts al PSC.', 'ids': ['H2']},
            {'label': 'Aliança al {H3.objectiu}%', 'txt': 'Pren vot de Junts i del PP sobretot.', 'ids': ['H3']}, {'label': 'Efecte Larrosa', 'txt': '+{H4.punts} punts.', 'ids': ['H4'], 'nomesSi': 'H4.punts'},
            {'label': 'Participació del {P.central}%', 'txt': 'Model de participació i mobilització diferencial.', 'ids': ['P', 'M']}])
# ---------------------------------------------------------------- Manresa · ERC (Marc Aloy)
F['manresa'] = dict(slug='manresa', mun='manresa', partit='ERC', regidors=25, majoria=13, objectiu='seguent', kpi='primera',
    oferta={'PSC': True, 'ERC': True, 'JUN': True, 'PP': True, 'VOX': True, 'CUP': True}, locals={'IMP': 0, 'FNC': 1}, real2023=m23('manresa', 'ERC'),
    coalicions=[['Govern actual (ERC + PSC + Impulsem)', ['ERC', 'PSC', 'IMP']], ['ERC + PSC + Fem-CUP', ['ERC', 'PSC', 'CUP']], ['ERC + Junts', ['ERC', 'JUN']],
                ['Junts + Impulsem + Aliança + PP + Vox', ['JUN', 'IMP', 'AC', 'PP', 'VOX']], ['Junts + PSC + Impulsem', ['JUN', 'PSC', 'IMP']]],
    hipotesis=[podem('manresa', 1.8, 851), ac_terra('manresa'),
        {'id': 'H2', 'nom': 'El Front Nacional no es presenta: el seu vot', 'tipus': 'retirada', 'candidatura': 'FNC', 'tot': True, 'a': {'JUN': 0.4, 'AC': 0.45}, 'estat': 'suposit',
         'nota': "Hipòtesi del simulador: el 40% a Junts (amb Avenç Nacionalista) i el 45% a Aliança; la resta es reparteix en proporció.", 'resum': 'FNC: 40% a Junts i 45% a Aliança',
         'control': {'camp': 'a.JUN', 'min': 0, 'max': 0.8, 'pas': 0.05, 'etiqueta': 'Part del vot del FNC que va a Junts'}},
        ac(14, {'IMP': 0.4, 'VOX': 0.35, 'JUN': 0.25, 'ERC': 0.2, 'PSC': 0.1}, "Decisió de l'equip del 28/11: Aliança molt forta, al 14%. Al Parlament de 2024 va treure el 9,4%."),
        candidat('H4', 'Aloy', 'ERC', ['JUN', 'PSC'], 2, "Decisió de l'equip: +2 punts, presos primer de Junts i del PSC."), *comuns('manresa')],
    passos=[{'label': 'Municipals 2023', 'txt': 'Punt de partida.'}, {'label': 'Model només amb dades (terra)', 'txt': "Els Comuns no es presenten; Aliança al seu resultat del Parlament.", 'ids': ['F2']},
            {'label': "El 29N d'ERC (sense Podem)", 'txt': "Senyal d'ERC al 29N, sense el pes de Podem ni el de la CUP.", 'ids': ['H1']}, {'label': 'El vot del FNC', 'txt': 'Junts i Aliança se\'l reparteixen.', 'ids': ['H2']},
            {'label': 'Aliança al {H3.objectiu}%', 'txt': "Pren vot d'Impulsem, Vox, Junts i ERC.", 'ids': ['H3']}, {'label': 'Efecte Aloy', 'txt': '+{H4.punts} punts.', 'ids': ['H4'], 'nomesSi': 'H4.punts'},
            {'label': 'Participació del {P.central}%', 'txt': 'Model de participació i mobilització diferencial.', 'ids': ['P', 'M']}])
# ---------------------------------------------------------------- Reus · ERC
F['reus'] = dict(slug='reus', mun='reus', partit='ERC', regidors=27, majoria=14, objectiu='seguent', kpi='primera',
    oferta={'PSC': True, 'ERC': True, 'JUN': True, 'COM': True, 'PP': True, 'VOX': True, 'CUP': True}, locals={'ARA': 0}, real2023=m23('reus', 'ERC'),
    coalicions=[['Govern actual (PSC + ERC + Ara Reus)', ['PSC', 'ERC', 'ARA']], ['ERC + PSC', ['ERC', 'PSC']], ['ERC + Junts + Ara Reus', ['ERC', 'JUN', 'ARA']],
                ['ERC + Junts + Ara Reus + CUP', ['ERC', 'JUN', 'ARA', 'CUP']], ['PSC + Junts + Ara Reus', ['PSC', 'JUN', 'ARA']], ['Junts + PP + Vox + Aliança', ['JUN', 'PP', 'VOX', 'AC']]],
    hipotesis=[podem('reus', 1.5, 736), ac_terra('reus'),
        ac(14, {'JUN': 0.6, 'VOX': 0.3, 'PP': 0.2, 'ARA': 0.05, 'ERC': 0.05, 'CUP': 0.05, 'PSC': 0.02}, "Hipòtesi del simulador (30/11): Aliança al 14%, amb vot pres sobretot de Junts, Vox i el PP. Al Parlament de 2024 va treure el 4,0%."),
        {'id': 'H2', 'nom': 'La CUP es queda al 3%', 'tipus': 'retirada', 'candidatura': 'CUP', 'fins_a': 3, 'a': {'ERC': 0.5, 'AC': 0.5}, 'estat': 'suposit',
         'nota': "Hipòtesi del simulador: la CUP baixa al 3% i el vot que perd va a parts iguals a ERC i Aliança.", 'resum': 'CUP al {fins_a}%',
         'control': {'camp': 'fins_a', 'min': 0, 'max': 8, 'pas': 0.5, 'unitat': '%', 'etiqueta': 'Vot de la CUP (%)'}},
        candidat('H4', 'Recasens', 'ERC', ['JUN', 'PSC'], 0, "Pendent de l'equip. Pres primer de Junts i del PSC."), *comuns('reus')],
    passos=[{'label': 'Municipals 2023', 'txt': 'Punt de partida.'}, {'label': 'Model només amb dades (terra)', 'txt': "Tendència de les generals i Aliança al seu resultat del Parlament.", 'ids': ['F2']},
            {'label': "El 29N d'ERC (sense Podem)", 'txt': "Senyal d'ERC al 29N, sense el pes de Podem ni el de la CUP.", 'ids': ['H1']}, {'label': 'Aliança al {H3.objectiu}%', 'txt': 'Pren vot de Junts, Vox i el PP sobretot.', 'ids': ['H3']},
            {'label': 'CUP al {H2.fins_a}%', 'txt': 'El vot que perd, meitat a ERC i meitat a Aliança.', 'ids': ['H2']}, {'label': 'Efecte Recasens', 'txt': '+{H4.punts} punts.', 'ids': ['H4'], 'nomesSi': 'H4.punts'},
            {'label': 'Participació del {P.central}%', 'txt': 'Model de participació i mobilització diferencial.', 'ids': ['P', 'M']}])
# ---------------------------------------------------------------- Badalona · ERC (Àlex Montornès)
_, valB = d29('badalona'); vmB = B['badalona']['census'] * B['badalona']['turnoutModel'] / 100 * (1 - B['badalona']['nullRate'])
F['badalona'] = dict(slug='badalona', mun='badalona', partit='ERC', regidors=27, majoria=14, objectiu='seguent', partitMajoria='PP',
    oferta={'PSC': True, 'ERC': True, 'JUN': True, 'COM': True, 'PP': True, 'VOX': True}, real2023=m23('badalona', 'ERC'),
    coalicions=[["PP sol (majoria absoluta d'Albiol)", ['PP']], ['PP + Vox + Aliança', ['PP', 'VOX', 'AC']], ['PSC + ERC + Comuns + Guanyem', ['PSC', 'ERC', 'COM', 'GBE']],
                ['Esquerres + Junts', ['PSC', 'ERC', 'COM', 'GBE', 'JUN']], ['ERC + PSC', ['ERC', 'PSC']], ['ERC + Comuns + Guanyem', ['ERC', 'COM', 'GBE']]],
    hipotesis=[
        {'id': 'F1', 'nom': 'Guanyem es presenta per separat dels Comuns (com el 2023)', 'tipus': 'llista_local', 'llista': 'COM', 'fraccio': round(6.11 / 13.1, 4), 'cap_a': 'GBE', 'estat': 'dada', 'terra': True,
         'nota': "El 2023, Badalona en Comú (7,0%) i Guanyem (6,1%) van per separat; les dades els sumen."},
        podem('badalona', 2.8), {'id': 'H5', 'nom': 'La pujada del PP al 29N no es trasllada a les municipals', 'tipus': 'beta', 'familia': 'PP', 'valor': 0, 'estat': 'suposit',
         'nota': "Decisió de l'equip (30/11): la base municipal d'Albiol ja inclou el seu vot (β del PP = 0).", 'control': {'min': 0, 'max': 1, 'pas': 0.05, 'etiqueta': 'β del PP'}},
        ac_terra('badalona'),
        {'id': 'H2', 'nom': 'Relleu de Dolors Sabater: vots de Guanyem a ERC', 'tipus': 'trasvas', 'cap_a': 'ERC', 'des_de': ['GBE'], 'punts': r2(100 * 2500 / vmB), 'maxim': 1, 'estat': 'suposit',
         'nota': "Decisió de l'equip: uns 2.500 vots de Guanyem passen a ERC.", 'resum': 'Guanyem → ERC +{punts}', 'control': {'min': 0, 'max': 5, 'pas': 0.25, 'unitat': 'p.', 'etiqueta': 'Vot de Guanyem que passa a ERC'}},
        ac(4, {'JUN': 0.35, 'PP': 0.25, 'ERC': 0.2, 'GBE': 0.15, 'VOX': 0.1, 'PSC': 0.03, 'COM': 0.03}, "Decisió de l'equip: Aliança al 4%, sense entrar al ple."),
        {'id': 'H6', 'nom': 'Retorn al PSC', 'tipus': 'trasvas', 'cap_a': 'PSC', 'des_de': ['PP'], 'punts': 3.5, 'maxim': 1, 'estat': 'suposit',
         'nota': "Decisió de l'equip: 3,5 punts del PP tornen al PSC.", 'resum': 'retorn al PSC +{punts}', 'control': {'min': 0, 'max': 8, 'pas': 0.5, 'unitat': 'p.', 'etiqueta': 'Punts del PP que tornen al PSC'}},
        candidat('H4', 'Montornès', 'ERC', ['PSC', 'COM', 'GBE'], 0, "Decisió de l'equip: sense efecte addicional. Pres primer de PSC, Comuns i Guanyem."), *comuns('badalona')],
    passos=[{'label': 'Municipals 2023', 'txt': 'Punt de partida.'}, {'label': 'Model només amb dades (terra)', 'txt': "Tendència de les generals; Guanyem per separat; Aliança al seu resultat del Parlament.", 'ids': ['F1', 'F2']},
            {'label': "El 29N d'ERC (sense Podem)", 'txt': "Senyal d'ERC al 29N, sense el pes de Podem.", 'ids': ['H1']}, {'label': 'El PP es queda a la base municipal', 'txt': 'β del PP = 0.', 'ids': ['H5']},
            {'label': 'Relleu de Sabater', 'txt': 'Vots de Guanyem a ERC.', 'ids': ['H2']}, {'label': 'Aliança al {H3.objectiu}%', 'txt': 'Sense entrar al ple.', 'ids': ['H3']},
            {'label': 'Retorn al PSC', 'txt': '+{H6.punts} punts del PP.', 'ids': ['H6']}, {'label': 'Efecte Montornès', 'txt': '+{H4.punts} punts.', 'ids': ['H4'], 'nomesSi': 'H4.punts'},
            {'label': 'Participació del {P.central}%', 'txt': 'Model de participació i mobilització diferencial.', 'ids': ['P', 'M']}])

# fotografia inicial (terra · on som · desitjable), en regidors del client; es pot canviar al panell
FOTO = {'lleida': ['7', '8', '9'], 'manresa': ['6', '6', '7'], 'reus': ['5', '6', '7'], 'badalona': ['2', '4', '5']}
for slug, f in F.items():
    p = os.path.join(R, '_infera/privat', slug); os.makedirs(p, exist_ok=True)
    old = os.path.join(p, 'model.json')
    if os.path.exists(old): f['foto'] = json.load(open(old)).get('foto', ['', '', ''])
    if not any(f.get('foto', [])): f['foto'] = FOTO[slug]
    json.dump(f, open(old, 'w'), ensure_ascii=False, indent=1); print('fitxa', slug)
