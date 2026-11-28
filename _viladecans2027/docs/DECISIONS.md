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
