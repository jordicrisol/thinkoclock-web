# Seguiment 29N · sistema central de la nit electoral

Panell global a **thinkoclock.eu/simulador29n** (també /simulador29N) per a Badalona, Roses, Manresa, Viladecans i Granollers.
Només fa servir resultats públics de l'escrutini provisional del 29N. No hi ha cap contrasenya ni token en aquest repositori.

## 1. Inventari dels simuladors

| Municipi | Codi font | Pàgina publicada | Adreça | Clau local de dades |
|---|---|---|---|---|
| Badalona | `_badalona/` | `badalona2027/index.html` | thinkoclock.eu/badalona2027 | `badalona2027.v1` |
| Roses | `_roses/` | `roses2027/index.html` | thinkoclock.eu/roses2027 | `roses2027.v1` |
| Manresa | `_manresa/` | `manresa2027/index.html` | thinkoclock.eu/manresa2027 | `manresa2027.v1` |
| Viladecans | `_viladecans2027/` | `viladecans2027/index.html` | thinkoclock.eu/viladecans2027 | `viladecans2027.v1` |
| Granollers | `_granollers2027/` | `granollers2027/index.html` | thinkoclock.eu/granollers2027 | `granollers2027.v1` |

**Com rebien els resultats abans del 29N:** cap connexió automàtica. A la pestanya *Election Night* s'hi entraven els vots a mà o s'importava un CSV/JSON; les dades es guardaven només al navegador de qui les entrava (`localStorage`), sense compartir-se entre dispositius.

**Com els reben ara:** cada pàgina d'accés (la part no xifrada) carrega `dades29n/pont.js` dins de l'aplicació desxifrada. El pont llegeix cada minut `dades29n/<municipi>.json`, n'omple l'entrada de la nit i recarrega la vista. Mostra una barra amb l'hora, el % escrutat i l'origen (MANUAL / AUTOMÀTIC). El contingut xifrat (model, dades, contrasenya) no s'ha tocat: és idèntic byte per byte. Si algú edita les dades dins d'un simulador, el pont es posa en pausa en aquell navegador fins que es prem «Tornar a les dades centrals».

## 2. Peces

| Peça | On | Què fa |
|---|---|---|
| Dades per municipi | `dades29n/<slug>.json` (públic) | Cens, votants, nuls, blancs, vots per candidatura, % escrutat, hora, versió i origen |
| Pont dels simuladors | `dades29n/pont.js` | Lectura cada minut i barra d'estat a cada simulador, amb el botó «Informe PDF» (totes les pàgines en disseny clar, via «Desa com a PDF») |
| Panell | `_seguiment29n/panell/` → `simulador29n/index.html` (xifrat) | Fitxes, comparació amb el 23J, projecció de regidors, entrada manual, PDF per municipi (botó «PDF per enviar»: al mòbil obre el menú de compartir; només inclou aquell municipi) |
| Configuració | `_seguiment29n/municipis.json` | Municipis, carpetes, claus i candidatures del 29N |
| Connexió dels simuladors | `_seguiment29n/scripts/connecta-simuladors.mjs` | Injecta el pont a les pàgines d'accés i als `publish.mjs` (idempotent) |
| Publicació del panell | `.github/workflows/panell-29n.yml` | Xifra el panell amb el secret `PANELL_29N_PW`. El 29/11 es comprova cada 10 minuts |
| Comprovació | `.github/workflows/comprovacio-29n.yml` | 18:35 i 18:50: comprova el runner, l'accés al Ministeri, el panell, les dades i els simuladors. Si falla, obre una incidència |
| Redirecció | `404.html` | /simulador29N i altres variants de majúscules |

**Recol·lector automàtic:** `_seguiment29n/recollector/recull.mjs` amb `.github/workflows/recollector-29n.yml`. El Ministeri bloqueja els servidors de fora d'Espanya, i per això el recol·lector s'executa en un *self-hosted runner* a l'ordinador del Jordi (etiqueta `29n`, Windows). S'engega a les 19:15 (amb reserves a les 19:25 i les 19:40), llegeix cada 2 minuts de 19:45 a 01:15 i desa un sol commit per lectura, només quan hi ha canvis. Dades del Ministeri: `backend-difu/scope/data/getScopeData/<scopeId>/1/2/1/0`, on scopeId és l'hexadecimal de `<codi INE>90`. Format verificat el 29/11 des del runner. L'estat (última lectura, errors) va a la branca `estat-29n` per no publicar Pages a cada lectura. Els municipis en mode manual no se sobreescriuen, i si el Ministeri dona un % escrutat més baix que l'últim desat, la lectura s'ignora. El panell permet canviar el mode i engegar o allargar el recol·lector (el token també necessita Actions: Read and write).

**Projecció de regidors:** el panell incorpora el motor de cada simulador (`src/engine/model.ts` amb `DEFAULT_PARAMS`). Si dins d'un simulador s'han canviat els paràmetres, aquell navegador pot mostrar una projecció diferent.

## 3. Entrada manual

1. Obre el panell i entra la contrasenya. Opcionalment, enganxa el token a la caixa «Token de GitHub».
2. Omple els municipis que vulguis. Cada bloc es marca sol en editar-lo. «Votants = suma» copia la suma al camp de votants.
3. **Desar tot**. Abans de desar es comprova:
   - candidatures + blancs + nuls = votants;
   - votants ≤ cens;
   - el % escrutat no baixa respecte de l'últim desat.

   Si un municipi falla, no es desa res.
4. **Amb token:** es fa un sol commit amb tots els municipis. GitHub Pages el publica en 1–2 minuts i la fitxa passa de «publicant-se» a «als simuladors». **Sense token:** només s'actualitzen els simuladors oberts en el mateix navegador.

### Token (permís limitat a aquest repositori)
github.com → foto → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
Fes servir aquests valors: nom `panell-29N`; caducitat 7 dies; **Only select repositories** → `jordicrisol/thinkoclock-web`; Repository permissions **Contents: Read and write** (i Actions: Read and write si mai s'activa el recol·lector). Copia'l i enganxa'l només al panell, on es desa al navegador. Esborra'l demà des de la mateixa pàgina.

## 4. Llista de comprovació per a la nit

- [ ] **Abans de les 19:30:** el secret `PANELL_29N_PW` existeix (Settings → Secrets and variables → Actions).
- [ ] Al cap de 10 minuts com a màxim, a Actions apareix «Panell 29N · publicar» en verd i thinkoclock.eu/simulador29n demana contrasenya.
- [ ] 19:00: no hi ha cap incidència nova «⚠️ 29N». Si n'hi ha, segueix el que diu.
- [ ] Obre el panell en l'ordinador on entraràs les dades. Comprova les 5 fitxes (SENSE DADES, v0).
- [ ] Opcional: desa el token i prem «Comprovar» (✓ Pot escriure al repositori).
- [ ] Obre els 5 simuladors en pestanyes del mateix navegador. Cadascun ha de mostrar la barra «29N · dades centrals» a baix a l'esquerra.
- [ ] 21:00 en endavant, quan el Ministeri publiqui dades (resultados.29neleccionesgenerales.es): copia els 5 municipis i prem **Desar tot**. Repeteix a cada actualització.
- [ ] Després de desar: les fitxes mostren l'hora i la versió nova. Al cap d'un minut els simuladors mostren el mateix % escrutat i «MANUAL».
- [ ] Si un simulador diu «en pausa», prem «Tornar a les dades centrals».
- [ ] Si «publicant-se» dura més de 5 minuts: Actions → «pages build and deployment». Mentrestant, els simuladors oberts al teu navegador ja tenen les dades.
- [ ] En acabar: esborra el token i, si vols, desactiva els workflows «Panell 29N» i «Comprovació 29N».

## 5. Afegir un municipi nou

1. El simulador ha d'existir com els actuals (`_<municipi>/` i `<municipi>2027/index.html`, amb `TEMPLATE_29N` i `KEY` a `src/state/store.ts`).
2. Afegeix-lo a `_seguiment29n/municipis.json`. Calen `slug`, `nom`, codi `ine`, carpetes `font` i `publicat`, `url`, `clauLocal` (la `KEY` del store), `clauSessio` i `candidatures` (les del `TEMPLATE_29N`).
3. Crea `dades29n/<slug>.json` copiant-ne un d'existent: `versio: 0`, `origen: "cap"`, vots a 0 i les candidatures del municipi.
4. Afegeix el motor a `_seguiment29n/panell/src/motors.ts` (tres `import` i una línia a `MOTORS`).
5. Executa `node _seguiment29n/scripts/connecta-simuladors.mjs` i afegeix l'adreça a la llista `R` de `404.html`.
6. Fes commit i push. L'Action torna a publicar el panell sola si hi ha el secret. Comprova-ho amb Actions → «Comprovació 29N» → Run workflow.

## 6. Després del 29N (des del 02/12/2026)

- **Resultat fixat a cada simulador:** `_<municipi>/src/data/resultat29n.json` conté el resultat del 29N (escrutini del Ministeri al 100%, provisional) copiat de `dades29n/<slug>.json`. És l'entrada per defecte de la pestanya *Election Night*: el simulador mostra l'estimació amb el 29N encara que no es pugui llegir res de fora. Si en un navegador l'entrada estava buida o era la de demostració, es posa sola.
- **Sense execucions programades:** el recol·lector, la comprovació i el panell ja no tenen hores programades (només «Run workflow» manual). Abans s'haurien tornat a engegar el 29 de novembre de 2027.
- **El pont es manté:** continua llegint `dades29n/<slug>.json` (ara fix) i dona el botó «Informe PDF». No cal cap runner.
- **Publicar els simuladors:** Actions → «Simuladors · publicar» → Run workflow. Cal un secret per simulador amb la seva contrasenya (`PW_BADALONA`, `PW_ROSES`, `PW_MANRESA`, `PW_VILADECANS`, `PW_GRANOLLERS`, `PW_REUS`, `PW_MOLLET`, `PW_LLEIDA`). També es pot fer en local: `cd _<municipi> && npm ci && npm run build && PW=... npm run publish:page`.
- **Resultats per secció censal del 29N:** al mapa de cada simulador hi ha el botó «Generals 29N» (també a la taula per secció). Dades: `_<municipi>/src/data/sections-2026.json`, generat amb `python3 _seguiment29n/scripts/seccions-29n.py <CONGRESO_DatEscrut_2026_<prov>.xls> --write` a partir del recompte del Congrés mesa a mesa (fitxer de la circumscripció, full «Mesas»). L'script comprova que la suma per secció quadra amb el total del municipi. Geometria: capa INE de 2026 (`geo-seccions-2026.json`); a Viladecans hi ha dues seccions noves (01-019 i 01-020). Són fitxers a part perquè `import_dossier.py` no els esborri.
  - Fet (02/12/2026): Badalona, Manresa, Viladecans, Granollers i Mollet (fitxer de Barcelona).
  - Pendent: Roses (Girona), Reus (Tarragona) i Lleida (Lleida). Cal el fitxer de cada circumscripció i fer-hi els mateixos canvis de `SectionMap.tsx`, `elections.ts` i `Geography.tsx`.
