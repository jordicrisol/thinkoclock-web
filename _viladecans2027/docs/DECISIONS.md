# Registre de decisions · VILADECANS 2027

## Decisions del client (28/11/2026)

| Decisió | Què implica | Desviació del brief |
|---|---|---|
| Publicar a thinkoclock.eu/viladecans2027, «en obert com fins ara» | GitHub Pages; pàgina xifrada amb contrasenya al navegador (AES-256-GCM, PBKDF2 600.000 iteracions) | **Sí.** El brief demana autenticació real al servidor, repositori privat i revocació d'accessos. Amb GitHub Pages no és possible: no hi ha usuaris ni revocació, i qui tingui la contrasenya hi té accés per sempre. |
| Codi dins de `thinkoclock-web` (repositori públic) | El codi font i les dades oficials són visibles a GitHub | **Sí.** El brief demana repositori privat. Les dades internes (prioritat de seccions) es mantenen fora del repositori (`private/`). La documentació metodològica, incloses les hipòtesis de l'equip, és visible al codi. |
| No esborrar ara l'historial antic del simulador | Les 12 versions sense xifrar continuen a l'historial públic | **Sí.** El brief demana revisar aquesta exposició abans de publicar. Pendent de decisió. |
| 29N amb VILADECANS 2027 (espai Election Night) | El simulador v2 (thinkoclock.eu/simulador29n) es va retirar el 28/11/2026 a petició de l'equip | No |

**Recomanació pendent:** migrar a Cloudflare Pages + Cloudflare Access (codi per correu, revocable per persona, gratuït fins a 50 usuaris) i a un repositori privat abans d'ampliar el nombre d'usuaris.

## Decisions de producte i tècniques

- **Stack:** React 19 + TypeScript + Vite, amb sortida en un sol fitxer perquè es pugui xifrar i servir des de GitHub Pages. Sense Tailwind ni D3: CSS amb variables de disseny i SVG propi. Així el control visual és total i el paquet és més petit. Zod per validar fitxers, Vitest per als tests i Playwright per a les captures de revisió.
- **Navegació:** sis espais amb enllaços persistents. Rutes amb `#nom` (compatibles amb Pages i amb el xifratge).
- **Tipografia:** Inter amb xifres tabulars per a dades i interfície; Playfair Display només per als títols de secció (vincle amb la marca Think O'Clock). El daurat de la marca es reserva per a la línia de majoria.
- **Terminologia:** «% d'escenaris simulats amb majoria absoluta», mai «probabilitat de guanyar».
- **Índex de salut del vot socialista:** **no inclòs** a la Release 1. El brief demana no fer-lo central fins que l'equip en validi components i pesos. Es pot recuperar del simulador v2.
- **Sense dades del 29N:** l'Overview mostra la referència del 23J traduïda a municipals, amb l'avís a la barra d'estat.
- **Llistes locals:** compten com a vots vàlids per a la barrera, però no reben escons (són diverses llistes petites).

## Model exploratori v1.0

- Fórmula del briefing: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`. Per a espais sense llista municipal el 2023: `ràtio × vot general`.
- β: PSC 0,10 · Comuns 0,90 · ERC 0,25 · PP 0,75 · Vox 0,90 · Junts 0,70.
- Hipòtesis manuals: efecte Olga +2 (d'ERC i Junts, fins al 50% del seu vot); Podemos dins ERC 3 punts (cap a Comuns); 148 exvotants de la CUP dins ERC; Cs, CUP i Aliança Catalana no es presenten; llistes locals 4,9%; votants municipals = 76% dels de les generals.
- **Canvis de la implementació respecte del simulador v2** (revisió matemàtica demanada pel brief):
  1. Els ajustos del 29N (Podemos, CUP) **no s'apliquen** quan es calcula la referència del 23J. Al v2 tampoc s'hi aplicaven; ara està garantit pel tipus de dades (`historical: true`).
  2. Desempat D'Hondt documentat (LOREG art. 163.1.c): més vots totals; si persisteix, ordre alfabètic com a substitut determinista del sorteig.
  3. La barrera s'aplica sobre vàlids amb el blanc inclòs, i amb les llistes locals al denominador.
- **Monte Carlo:** paràmetres del briefing original (σ PSC 3,5; ERC −0,6 × error PSC + N(0; 1,5); resta 0,5 + 0,045 × %). Llavor per defecte 20261129. Forquilla = percentils 10–90.

## Validació feta (28/11/2026)

- 17 tests del motor: plens de 2015 (llista per llista) i 2023 exactes, suma de 25 escons, barrera, desempat, reproductibilitat de la simulació, validació de CSV i JSON, model neutre = municipals 2023.
- Revisió visual amb captures a 1440 px i 390 px, en mode clar i fosc, a les sis pàgines.
- Pantalla de contrasenya provada en navegador real (correcta, incorrecta, recàrrega amb ruta).

## Dades oficials completes (novembre 2026)

| Decisió | Detall |
|---|---|
| Font principal: Dades Obertes de Catalunya (ntc4-rnwr, irrv-2mfc) | Municipals 2015, 2019 i 2023; generals 2015, 2016, 2019A i 2019N; Parlament 2021 i 2024. Validat vot a vot amb les municipals publicades. Importació: `scripts/import_dossier.py` des de `_dades-electorals/municipis/viladecans`. |
| Generals 2023 es mantenen de l'Interior | Inclou el vot exterior (CERA) i és la base del model i dels tests. La Generalitat no el compta: diferències de menys de 50 vots per partit. |
| Generals 2015–2019 de la Generalitat | Sense vot exterior. Respecte de l'Interior, diferències de menys de 0,3 punts. Coherent amb les municipals, on no hi ha vot exterior. |
| Seccions censals | 2023 i 2024: les mateixes 47 seccions (municipals, generals, Parlament). 2019: 45 seccions, límits diferents; no es comparen per secció. |
| Viladecans Sí Se Puede - Front Municipalista (2019) | S'assigna a llistes locals, no als comuns: va competir contra Podem i Viladecans En Comú. |
| Mapa per seccions | Geometries de l'INE (OGC API Features), seccionat a 1 de gener de 2024: quadra amb les 47 seccions de M2023, G2023 i P2024. La capa de gener de 2023 no té 01-017 i 01-018 (creades durant el 2023). Les seccions 01-000 i 02-000 són territori sense electors. Colors per quintils, un sol to. |
| Municipals 2019 | Completes: PP 996, Vox 747, Junts 1.179 ja no són agregats. |

## Pendent (inventari de dades i funcionalitats)

| Element | Necessita | Release |
|---|---|---|
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) | 29N |
| Mapa del 29N | Capa INE 2026 (49 seccions habitades: dues de noves respecte de 2024) i correspondència amb les de 2024 | 29N |
| Comparador d'escenaris (desar, duplicar, comparar) | Desenvolupament | R2 |
| Exportació PDF executiu i PNG | Desenvolupament | R2 |
| Autenticació real i repositori privat | Decisió d'allotjament | Abans d'R2 |
| Calibrar l'efecte Olga | Taules de l'enquesta de Gesop | R2 |
| Mode resultats municipals 2027 | Desenvolupament | R3 |


## Espai Profiles: vot per perfils (02/12/2026)

- **Què és:** estimació del vot del 29N per edat, sexe, estudis i renda, i per secció censal (seccionat INE de 2026, 49 seccions). Model multinomial sobre els baròmetres del CEO de 2026 (REO1167 i REO1169), postestratificat amb l'INE (ADRH 2024, Cens 2021) i calibrat perquè cada secció sumi el recompte real del 29N.
- **Dades internes:** les estimacions, la tipologia i la lectura estratègica són a `private/perfils-29n.json`, fora del repositori (decisió de l'equip, 02/12/2026). Si el fitxer no hi és en compilar, la pàgina ho diu i no mostra res més.
- **Conseqüència per publicar:** el flux «Simuladors · publicar» de GitHub compila sense `private/`. Si es torna a executar, la pàgina publicada perd aquest espai fins que es torni a xifrar en local amb el fitxer.
- **Seccionat:** el 2026 l'INE va renumerar o redibuixar 01-002, 01-014, 01-017, 01-018 i 02-028, i va crear 01-019 i 01-020. Els canvis respecte al 2023 es calculen per unitats comparables (01-014 + 01-019; 01-018 + 01-020 + 02-028).
- **Avís per a Geography:** la geometria de 2024 (`geo-seccions.json`) numera al revés que els resultats les seccions 01-002 i 01-017. Ho mostren l'electorat i la població de l'INE. El mapa de les eleccions de 2023 i 2024 pinta aquestes dues seccions intercanviades. Pendent de corregir.

## Motor estadístic v2.0 (04/12/2026)

- **Substitueix el model exploratori v1.0.** El motor (`src/engine/model.ts`, `simulate.ts`) implementa el model S2 de `_model/` (Python), estimat i validat fora de mostra amb 12 municipis. Paràmetres a `src/data/motor.json`, generat amb `scripts/import_motor.py` després de `cd _model && python -m model.run`.
- **Fórmula:** Municipal 2023 + β × (generals 29N − generals 23J), amb β estimats (PSC 0,73; comú 0,63). ERC i Comuns del 29N com a bloc (Podem anava amb ERC): es retiren les hipòtesis «Podemos dins ERC» i «exvotants CUP».
- **Oferta 2027 (equip, 04/12/2026):** PSC, PP, Comuns, Vox, ERC, Junts, Alhora, Aliança Catalana i altres. Cs i CUP no. Aliança i Alhora: ràtio d'entrada × darrer resultat supramunicipal. Nova família `ALH` (Alhora).
- **Hipòtesis de context de l'equip (H1–H4), separades i desactivades per defecte.** Botó «Activar les hipòtesis de l'equip» al Scenario Lab: β PSC 0,44 (Baix Llobregat), desgast +2 (ERC → PSC), Aliança al 4% (de Vox i PP), efecte alcaldessa +3 (d'ERC, Junts i Comuns). L'efecte Olga passa a ser H4 i per defecte val 0.
- **Simulació:** bootstrap per blocs dels errors fora de mostra (escala 1,0, calibrada al 80%), en lloc de σ PSC 3,5. Forquilla per defecte: 7–13 regidors.
- **Participació:** % del cens (model T1, 59,5%), en lloc de la ràtio sobre els votants de les generals. Només afecta els vots absoluts.
- **Estat desat:** la clau de `localStorage` passa a `viladecans2027.v2`; els paràmetres desats amb la v1 no es carreguen.
- **Proves:** 22 tests, inclosa la d'acceptació (reprodueix la projecció de `_model` amb el 29N: %, regidors i forquilla ±1).
- **Pendent de publicar:** cal compilar i xifrar en local amb `private/perfils-29n.json` (el flux de GitHub perd l'espai Profiles).
