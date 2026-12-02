# Generals 29N per secció censal: suma el recompte del Congrés mesa a mesa (fitxer «CONGRESO_DatEscrut_2026_<prov>.xls»,
# full «Mesas») per districte-secció i escriu _<municipi>/src/data/sections-2026.json ({"G2026": {...}}).
# Comprova que la suma quadra amb el full «Municipios» i amb dades29n/<slug>.json. Ús:
#   python3 _seguiment29n/scripts/seccions-29n.py <fitxer.xls> [--write]
# Els municipis que no surten al fitxer (una altra circumscripció) se salten.
import xlrd, json, sys, os
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
XLS=sys.argv[1]
MUN={'badalona':('_badalona','BADALONA'),'manresa':('_manresa','MANRESA'),'viladecans':('_viladecans2027','VILADECANS'),
     'granollers':('_granollers2027','GRANOLLERS'),'mollet':('_mollet2027','MOLLET DEL VALLÈS'),
     'roses':('_roses','ROSES'),'reus':('_reus2027','REUS'),'lleida':('_lleida2027','LLEIDA')}
b=xlrd.open_workbook(XLS); sh=b.sheet_by_name('Mesas'); mu=b.sheet_by_name('Municipios')
H=[sh.cell_value(0,c) for c in range(sh.ncols)]; PARTIES=H[13:]
HM=[mu.cell_value(0,c) for c in range(mu.ncols)]
vil=b.sheet_by_name('Viladecans') if 'Viladecans' in b.sheet_names() else None
report={}
for slug,(font,name) in MUN.items():
    d=json.load(open(f'{REPO}/dades29n/{slug}.json'))
    fila2fam={c['nom']:c['familia'] for c in d['candidatures']}
    sig2fam={x['sigles']:fila2fam[x['fila']] for x in d['ministeri']['detall']}
    secs={}
    rows=[[sh.cell_value(r,c) for c in range(sh.ncols)] for r in range(1,sh.nrows) if sh.cell_value(r,2)==name]
    if not rows: continue
    for row in rows:
        r=dict(zip(H,row)); dist,sec,_=r['Mesa'].split('-'); k=f'{int(dist):02d}-{int(sec):03d}'
        s=secs.setdefault(k,{'census':0,'voters':0,'null':0,'blank':0,'votes':{}})
        s['census']+=int(r['Censo Total']); s['voters']+=int(r['Votos Totales']); s['null']+=int(r['Votos Nulos']); s['blank']+=int(r['Votos Blancos'])
        for p in PARTIES:
            v=int(r[p]);
            if v: f=sig2fam[p]; s['votes'][f]=s['votes'].get(f,0)+v
    # checks against municipal sheet and dades29n
    m=dict(zip(HM,[[mu.cell_value(r,c) for c in range(mu.ncols)] for r in range(1,mu.nrows) if mu.cell_value(r,2)==name][0]))
    tot=lambda f: sum(s[f] for s in secs.values())
    fam={}
    for s in secs.values():
        for f,v in s['votes'].items(): fam[f]=fam.get(f,0)+v
    dfam={}
    for c in d['candidatures']: dfam[c['familia']]=dfam.get(c['familia'],0)+c['vots']
    dfam={k:v for k,v in dfam.items() if v}
    ok={'voters':tot('voters')==int(m['Votos Totales'])==d['votants'],'null':tot('null')==d['nuls'],'blank':tot('blank')==d['blancs'],'census':tot('census')==int(m['Censo Total']),'fam':fam==dfam}
    for s in secs.values(): assert s['voters']-s['null']==s['blank']+sum(s['votes'].values()), ('quadra',slug)
    if slug=='viladecans' and vil:
        vr=[[vil.cell_value(r,c) for c in range(vil.ncols)] for r in range(1,vil.nrows)]
        ok['full_viladecans']=sorted(map(str,vr))==sorted(map(str,rows))
    secd=json.load(open(f'{REPO}/{font}/src/data/sections.json'))
    geo={f['s'] for f in json.load(open(f'{REPO}/{font}/src/data/geo-seccions.json'))['features']}
    k23=set(secd['M2023']); k26=set(secs)
    report[slug]={'mesas':len(rows),'seccions':len(secs),'ok':ok,'nou_vs_M2023':sorted(k26-k23),'falta_vs_M2023':sorted(k23-k26),'sense_geo':sorted(k26-geo)}
    if '--write' in sys.argv:
        json.dump({'G2026':dict(sorted(secs.items()))},open(f'{REPO}/{font}/src/data/sections-2026.json','w'),ensure_ascii=False,separators=(',',':'))
print(json.dumps(report,indent=1,ensure_ascii=False))
