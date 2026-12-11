# Textos d'esborrany (privat/<slug>/informe.json) i fitxa del gestor (privat/informes/<slug>.json) dels informes d'assaig:
# Lleida (PSC, plantilla de Viladecans) i Manresa, Reus i Badalona (ERC, plantilla de Mollet).
# Tot es calcula amb les dades (src/informes/<slug>-dades.json); les xifres de la projecció hi van com a {{marques}} que l'informe omple amb el motor.
# Ús: python3 scripts/assaig_textos.py   (després de build_assaig.py i assaig_fitxes.py)
import json, os
R = os.path.normpath(os.path.join(os.path.dirname(__file__), '../..'))
I = lambda *p: os.path.join(R, '_infera', *p)
def n0(x): return f'{round(x):,}'.replace(',', '.')
def n1(x): return f'{x:.1f}'.replace('.', ',')
def pc(x): return n1(x) + '%'
ORD = ['', 'primera', 'segona', 'tercera', 'quarta', 'cinquena', 'sisena']
NOMS = {'PSC': 'PSC', 'ERC': 'ERC', 'JUN': 'Junts', 'COM': 'Comuns', 'PP': 'PP', 'VOX': 'Vox', 'CUP': 'CUP', 'AC': 'Aliança'}
META = {
    'lleida': dict(nom='Lleida', client='PSC Lleida', candidat='Fèlix Larrosa', sim='https://thinkoclock.eu/lleida2027/', data='2026-12-10'),
    'manresa': dict(nom='Manresa', client='ERC Manresa', candidat='Marc Aloy', sim='https://thinkoclock.eu/manresa2027/', data='2026-12-10'),
    'reus': dict(nom='Reus', client='ERC Reus', candidat='Candidatura d\'ERC', sim='https://thinkoclock.eu/reus2027/', data='2026-12-10'),
    'badalona': dict(nom='Badalona', client='ERC Badalona', candidat='Àlex Montornès', sim='https://thinkoclock.eu/badalona2027/', data='2026-12-10'),
}
REVISATS = {'lleida'}  # informes que l'equip ja ha revisat: sense la franja d'esborrany
ESB = "Informe d'assaig generat a partir del simulador del 29N i de les dades oficials. Les hipòtesis són les del simulador i els textos són automàtics: cal revisar-los amb l'equip abans de compartir-lo."
PECES = [["Dossier electoral", "Totes les eleccions des de 1977, per secció censal, amb mapes i sèries."], ["Projecció 2027", "Motor validat amb 17 mètodes i municipals des de 1995. Error mitjà en el vot d'ERC: 2,4 punts."],
         ["Informe interactiu", "Una eina privada per a cada candidatura, per provar hipòtesis i veure el ple."], ["Informe i sessió", "Un informe com aquest i una sessió de treball amb l'equip local."]]

for slug, m in META.items():
    D = json.load(open(I('src/informes', f'{slug}-dades.json'))); F = json.load(open(I('privat', slug, 'model.json')))
    P = F['partit']; S = D['seccions']; ids = sorted(S); NS = len(ids); B29 = D['base'] == 'G2026'
    res = D['resultat']; me = next(x for x in res if x['f'] == P); rank = res.index(me) + 1
    ser = D['serie']; H = {h['id']: h for h in F['hipotesis']}
    def sv(id_, f):
        if isinstance(ser, dict): return None
        return next((x[f] for x in ser if x['id'] == id_), None)
    nel = sum(len(v) for v in D['participacio'].values())
    ac = H.get('H3', {}).get('objectiu'); ac24 = H.get('F2', {}).get('objectiu')
    pM = {y: v for y, v in D['participacio']['M']}
    if P == 'ERC':
        top = sorted(ids, key=lambda s: -(S[s].get('dorm') if B29 else S[s]['ercM23']))[:8]
        rM, rG = sv('M20231', 'ERC'), sv('G20231', 'ERC'); rat = rM / rG if rM and rG else None
        dorm = D['erc29'] - D['ercM23']
        idea = (f"El 29N, ERC + Podem va treure el {pc(me['p'])} a {m['nom']}. Amb les hipòtesis del simulador, ERC fa {{{{erc}}}} regidors i és primera força en {{{{primera10}}}} de cada 10 escenaris: el següent regidor és a uns {{{{falten}}}} vots.")
        if F.get('partitMajoria'):
            idea = (f"El 29N, ERC + Podem va treure el {pc(me['p'])} a {m['nom']}, el seu millor resultat en unes generals. Amb les hipòtesis del simulador, ERC fa {{{{erc}}}} regidors i el PP conserva la majoria absoluta en el {{{{maj}}}}% dels escenaris.")
        conc = [[f"ERC + Podem és {ORD[rank]} força el 29N.", f"Treu el {pc(me['p'])}, {n1(me['p'] - me['p23'])} punts més que el 23J ({pc(me['p23'])})."],
                [f"A les municipals ERC rendeix ×{n1(rat).replace(',', ',')}" if rat and rat >= 1 else "A les municipals ERC rendeix menys que a les generals", f"respecte de les generals de 2023 ({pc(rM)} contra {pc(rG)})." if rat else ''],
                ([f"Hi ha uns {n0(round(dorm, -2))} vots del 29N", f"que no van votar ERC a les municipals de 2023. Vuit seccions en concentren {n0(round(sum(S[s]['dorm'] for s in top), -2))}."] if B29 else
                 [f"ERC va treure {n0(D['ercM23'])} vots a les municipals de 2023", f"i ERC + Podem, {n0(D['erc29'])} el 29N. Vuit seccions concentren {n0(round(sum(S[s]['ercM23'] for s in top), -2))} dels vots municipals."]),
                ["La projecció dona {{erc}} regidors", "(entre {{forq}}), i el següent és a uns {{falten}} vots."],
                (["El PP té majoria absoluta en el {{maj}}% dels escenaris.", "L'alternativa necessita sumar totes les esquerres i Junts."] if F.get('partitMajoria') else
                 ["ERC és primera força en el {{primera}}% dels escenaris.", "La majoria amb ERC més probable és {{best}} ({{bestP}}%)."]),
                [f"Aliança Catalana és la gran incògnita:", f"la hipòtesi del simulador la situa al {n1(ac)}% (al Parlament de 2024 va treure el {pc(ac24)})." if ac else '']]
        prio = [["Mobilitzar el vot del 29N" if B29 else "Consolidar el vot municipal", f"Començar per les vuit seccions amb més {'vot «dormit»' if B29 else "vots d'ERC a les municipals"}: {', '.join(top)}.", 'dorm' if B29 else 'm23'],
                ["Pujar la participació", f"Cada punt de participació són uns {n0(round(D['cens29'] / 1000) * 10)} votants. Al model, ERC hi guanya quan vota més gent.", 'part'],
                ["Ocupar l'espai de Podem", f"Una part del 29N era vot de Podem (uns {n1(H['H1']['pes'])} punts). Si ERC se'l queda, el senyal del 29N puja.", 'erc'],
                ["Calibrar amb una enquesta", "Les hipòtesis del simulador (Aliança, efecte candidat, participació) són supòsits. Una enquesta municipal permetria afinar-les i actualitzar la projecció.", None]]
        capes = [[str(nel), f"eleccions a {m['nom']} des de 1977, secció per secció", f"La història de {m['nom']}", f"ERC a les municipals de 2023: {pc(rM)}; a les generals del 23J: {pc(rG)}. A les municipals vota menys gent: el {n0(pM.get(2023, 0))}% el 2023." if rM else ''],
                 ["17", "mètodes provats contra totes les municipals de 1995 a 2023", "ERC en altres ciutats", "12 municipis catalans i 86 resultats municipals d'ERC. Ens quedem amb el mètode que menys falla: una part del canvi de les generals i les autonòmiques arriba a les municipals. Error mitjà en el vot d'ERC: 2,4 punts."],
                 [str(sum(1 for h in F['hipotesis'] if h['estat'] == 'suposit')), "hipòtesis del simulador, separades de les dades", "El que sap l'equip", ' '.join(h['nom'] + '.' for h in F['hipotesis'] if h['estat'] == 'suposit')]]
        inf = dict(slug=slug, municipi=m['nom'], client=f"Esquerra Republicana · {m['nom']}", partit='ERC', color='#EF6A2C', plantilla='erc', titol=f"{m['nom']} després del 29N",
                   subtitol=f"El 29N d'ERC a {m['nom']} i el que vol dir per al maig de 2027", peu=f"Document de treball per a l'equip d'Esquerra Republicana de {m['nom']} · Assaig · 10 de desembre de 2026 · Confidencial",
                   esborrany=ESB, idea=idea, noms={'ERC': 'ERC + Podem', 'COM': 'Comuns'} | ({'GBE': 'Guanyem'} if slug == 'badalona' else {}), conclusions=conc, prioritats=prio, capes=capes, peces=PECES,
                   annex=[["Fonts", "Resultats per secció de totes les eleccions des de 1977: Dades Obertes de Catalunya. 29N: Ministeri de l'Interior, escrutini provisional al 100%." + (" Seccions: INE (2026)." if B29 else " El 29N per secció encara no és a l'informe.")],
                          ["Model", "Motor S2 de Think O'Clock: una part del canvi de les generals i les autonòmiques passa a les municipals. Incertesa: 5.000 simulacions amb els errors reals del passat. D'Hondt amb barrera del 5%."],
                          ["Preparat per a una enquesta", "Les hipòtesis de l'equip són a part i es poden recalibrar amb una enquesta municipal sense tocar el model."]],
                   mapSkip={'reus': 8}.get(slug, 0), confidencial=f"Document confidencial per a ERC {m['nom']}. No conté dades ni hipòtesis d'altres candidatures o clients. Les projeccions són escenaris, no prediccions.", laboratori=m['sim'])
    else:  # Lleida, PSC (plantilla de Viladecans)
        psc29, pscM23 = me['v'], D['ercM23']
        esq = sum(x['v'] for x in res if x['f'] in ('ERC', 'COM')); vox = next((x['v'] for x in res if x['f'] == 'VOX'), 0)
        abst = round(sum(S[s]['cens'] * (100 - (S[s]['part'] or 0)) / 100 for s in ids), -2)
        top = sorted(ids, key=lambda s: -S[s]['vots'])[:6]; topPP = sorted(ids, key=lambda s: -S[s]['p'].get('PP', 0))[:5]
        sm, sg_ = D['serie']['M'], D['serie']['G']
        inf = dict(slug=slug, municipi=m['nom'], client='PSC Lleida', partit='PSC', color='#E3242B', titol='Lleida després del 29N', subtitol="La foto electoral del PSC i el que vol dir per al 2027",
                   peu="Document de treball per a l'alcalde i el seu equip · Assaig · 10 de desembre de 2026", esborrany=ESB,
                   idea=[f"El PSC guanya el 29N a Lleida amb el {pc(me['p'])}.", "Amb les hipòtesis del simulador, fa {{psc}} regidors i és primera força: la clau és que no se li escapi el vot municipal."],
                   ciutat=dict(titol="Lleida en xifres electorals", kpis=[[n0(D['cens29']), "electors al cens del 29N"], [pc(D['participacio29n']), "de participació el 29N"], [pc(D['partM23']), "de participació a les municipals de 2023"],
                               [str(NS), "seccions censals"], [pc(me['p']), "vot al PSC el 29N"], [pc(next(x['p'] for x in res if x['f'] == 'PP')), "vot al PP el 29N, segona força"]],
                               font="Ministeri de l'Interior (29N) i Dades Obertes de Catalunya (municipals de 2023)."),
                   mapes=[['psc', 'Vot al PSC'], ['dpsc', '29N − 23J' if B29 else 'Municipals − 23J'], ['pp', 'PP'], ['vox', 'Vox'], ['jun', 'Junts'], ['part', 'Participació']],
                   textos=dict(serie=[f"A les municipals, el PSC ha anat del <b>{pc(sm[0][1])}</b> ({sm[0][0]}) al <b>{pc(sm[-1][1])}</b> ({sm[-1][0]}).", f"A les generals, del <b>{pc(sg_[0][1])}</b> ({sg_[0][0]}) al <b>{pc(sg_[-1][1])}</b> del 29N.",
                                       "El vot municipal i el general no es mouen igual: un bon resultat a les generals no garanteix el 2027."], serieSrc="Generals 2015 = 20D; 2016 = 26J; 2019 = 28A; 2026 = 29N. ",
                               serieY=[10, 50], serieYt=[10, 20, 30, 40, 50], serieXt=[2015, 2019, 2023, 2026.9], **({} if B29 else dict(dpscTitol='PSC: municipals 2023 − 23J', mapaPeu="% sobre vots vàlids a les municipals de 2023 (encara no tenim el 29N per secció).",
                               mapaSrc="La comparació és amb les generals del 23J a la mateixa secció.")), capesSrc="Hipòtesis del simulador LLEIDA 2027, pendents de revisar amb l'equip.",
                               **({} if B29 else {'r29Src': "Font: Ministeri de l'Interior, escrutini provisional al 100% (total municipal)."}), bossesTitol="Els vots que falten són pocs. N'hi ha milers a l'abast", bossesSrc="Totals municipals del recompte; mapes per secció " + ("del 29N." if B29 else "de les municipals de 2023.")),
                   conclusions=[["El PSC guanya el 29N.", f"Treu el {pc(me['p'])} i {n0(psc29)} vots; el 23J, el {pc(me['p23'])}."],
                                ["El PP és el rival.", f"Segona força el 29N amb el {pc(next(x['p'] for x in res if x['f'] == 'PP'))}."],
                                ["El vot municipal és més petit.", f"A les municipals de 2023 el PSC va treure {n0(pscM23)} vots, {n0(psc29 - pscM23)} menys que el 29N."],
                                ["Aliança Catalana pot canviar el ple.", f"La hipòtesi del simulador la situa al {n1(ac)}% (al Parlament de 2024, {pc(ac24)})."],
                                ["Projecció: {{psc}} regidors.", "El següent és a uns {{falten}} vots."],
                                ["La participació ho decideix.", f"El 29N va votar el {pc(D['participacio29n'])}; a les municipals de 2023, el {pc(D['partM23'])}."]],
                   prioritats=[["Fer municipal el vot socialista del 29N", f"{n0(psc29 - pscM23)} vots del PSC al 29N no ho van ser a les municipals. Seccions amb més vot socialista: {', '.join(top)}.", top, 'psc'],
                               ["Pujar la participació als barris", "La participació municipal és més baixa: cada punt són uns " + n0(round(D['cens29'] / 1000) * 10) + " votants.", [], 'part'],
                               ["Disputar el vot al PP", f"Seccions on el PP és més fort: {', '.join(topPP)}.", topPP, 'pp'],
                               ["Sumar el vot progressista", f"{n0(round(esq, -2))} votants d'ERC i Comuns el 29N: una part pot fer el salt al PSC a les municipals.", [], 'esq']],
                   projeccio=dict(pasNota="Els esglaons centrals són hipòtesis del simulador; el primer canvi i la participació s'estimen amb dades.", total=F['regidors'], majoria=F['majoria'], error='±3,3',
                                  objectiu='seguent', kpi='primera', seccions=NS,
                                  capes=[[str(nel), "eleccions des de 1977, secció per secció", "La història de Lleida", f"A les municipals el PSC ha anat del {pc(sm[0][1])} al {pc(sm[-1][1])}."],
                                         ["17", "mètodes provats contra les municipals de 1995 a 2023", "El PSC en altres ciutats", "12 municipis catalans. Ens quedem amb el mètode que menys falla."],
                                         [str(sum(1 for h in F['hipotesis'] if h['estat'] == 'suposit')), "hipòtesis del simulador", "El que sap l'equip", ' '.join(h['nom'] + '.' for h in F['hipotesis'] if h['estat'] == 'suposit')]],
                                  foto=[["", "El nostre terra", "El que dona el model només amb dades."], ["", "On estimem que som", "Amb una participació del {{t0}}–{{t1}}%, el PSC treu al voltant del {{pct}}% i {{psc}} regidors."],
                                        ["", "El desitjable", "Ens falten ≈ {{falten}} vots: {{baixa}} amb una participació del {{t0}}% i {{alta}} amb el {{t1}}%. Uns {{perSeccio}} vots per secció censal."]]),
                   bosses=[[psc29 - pscM23, "Vot socialista del 29N", "Vots del PSC al 29N que no van ser vot del PSC a les municipals de 2023.", 'psc'], [abst, "No van votar a les municipals", "Electors que es van abstenir el 2023.", 'part'],
                           [round(esq, -2), "Votants d'ERC i Comuns", "La reserva progressista del 29N.", 'esq'], [vox, "Votants de Vox", "Vot treballador en disputa.", 'vox']],
                   annex=dict(fonts=[["Resultats", "recompte de les municipals de 2023 i les generals del 23J per secció censal (Dades Obertes de Catalunya) i total municipal del 29N (Ministeri de l'Interior)."],
                                     ["Ple de 2027", "motor S2 de Think O'Clock, mètode escollit entre 17 provats amb les municipals de 1995 a 2023; 5.000 simulacions amb els errors reals."]],
                              gesopTitol="Preparat per a una enquesta", gesop="Les hipòtesis del simulador són a part i es poden recalibrar amb una enquesta municipal sense tocar el model.",
                              confidencial="Document confidencial per al PSC de Lleida. Les projeccions són escenaris, no prediccions."),
                   tancament="Esborrany per treballar amb l'equip: quatre prioritats per al 2027.", laboratori=m['sim'], noms={'ERC': 'ERC + Podem'}, mapSkip=12)
    if slug in REVISATS: inf.pop('esborrany', None)
    json.dump(inf, open(I('privat', slug, 'informe.json'), 'w'), ensure_ascii=False, indent=1)
    meta = dict(slug=slug, mun=F['mun'], nom=m['nom'], client=m['client'], partit=P, candidat=m['candidat'], estat='Assaig (esborrany)', data=m['data'], simulador=m['sim'],
                ple=F['regidors'], majoria=F['majoria'], participacio={'min': H['P']['central'] - 2, 'central': H['P']['central'], 'max': H['P']['central'] + 2, 'model': H['P']['central']},
                pas=[], hipotesis=[], onsom={}, fotografia={})
    json.dump(meta, open(I('privat/informes', f'{slug}.json'), 'w'), ensure_ascii=False, indent=1)
    print('textos', slug)
