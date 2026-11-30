# Registre de decisions · BADALONA 2027

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació; base directa: ROSES 2027, ja centrada en ERC) calibrada per a Badalona. Client: ERC Badalona (cap de llista: Àlex Montornès). El producte es llegeix des d'ERC: regidors, barrera del 5%, majoria absoluta d'Albiol i majories alternatives.

## Decisions del client (29/11/2026)

| Decisió | Què implica |
|---|---|
| Publicar a thinkoclock.eu/badalona2027, xifrat amb contrasenya | GitHub Pages; xifratge al navegador (AES-256-GCM, PBKDF2 600.000 iteracions). Sense usuaris ni revocació: qui tingui la contrasenya hi té accés per sempre. La contrasenya no es desa al repositori. |
| Codi dins de `thinkoclock-web` (repositori públic), carpeta `_badalona` | El codi, les dades oficials, aquest registre i les hipòtesis són visibles a GitHub. El mateix repositori conté productes per a altres clients (PSC Viladecans i Granollers, ERC Manresa, ERC-SOM Roses): no s'hi comparteixen dades internes ni hipòtesis entre clients. |
| Candidatures 2027 | Es presenten per separat PP (Albiol), PSC, ERC, Badalona en Comú Podem, Guanyem (Marcel Vivet), Junts (Mercè Escudero), Vox i Aliança Catalana. **ERC es presenta sola** (ERC-AM, com el 2023). No es presenten Cs ni la CUP. |
| Efecte Montornès | **0 punts.** Montornès ja era el cap de llista el 2023: el seu efecte és a la base. |
| Efecte Albiol | **Igual que el 2023** (0 punts addicionals). El 55,7% del PP ja és a la base. |
| Relleu de Dolors Sabater (29/11/2026, 17:49) | Marcel Vivet substitueix Dolors Sabater a Guanyem: **uns 2.500 vots de Guanyem passen a ERC.** Model v1.1. |
| Revisió amb els resultats del 29N (30/11/2026) | L'impacte del PP de les generals a les municipals estava sobredimensionat: **β PP 0**. **Aliança Catalana absorbeix vot sense entrar al ple: 4%**, amb més pes del PP. **Una part del vot torna al PSC: 3,5 punts del PP.** Objectiu de l'equip: PSC al voltant de 5 regidors i Albiol a 17–18. Model v1.2. |

Recomanació, com als altres productes: Cloudflare Pages + Access i un repositori privat abans d'ampliar el nombre d'usuaris.

## Mida del ple: 27 regidors

Badalona supera els 100.000 habitants: LOREG art. 179, 25 regidors + 1 per cada 100.000 habitants o fracció → 27 (majoria 14). Tots els plens des de 1979 han estat de 27. `SEATS`, `MAJ` i `SEATS_2023` són a `src/data/families.ts`.

## Dades (agent `_dades-electorals`, petició `badalona`, 29/11/2026)

- 51 convocatòries des de 1977. Seccions censals: 146 (2015), 145 (2019) i 149 (2023 i 2024, amb la mateixa codificació). Geometries INE 2023 (156 polígons), 2024 i 2026 (158). La capa de 2024 quadra amb les 149 seccions de 2023 i 2024; la de 2023 no té 04-017 ni 08-014. Les zones 01-000 a 09-000 no tenen electors.
- **Coherència interna:** el D'Hondt reprodueix els 12 plens de 1979 a 2023 llista per llista. Suma de seccions = municipi, vot a vot, a totes les convocatòries de 2015 a 2024. Avisos de la font sense efecte en el model: Congrés 1979, municipals 1979, 1987 i 1995 (diferències municipi/seccions) i generals 2015 (la Generalitat publica 85 vots vàlids més que la suma de candidatures + blanc).
- **Contrast extern:**
  - Municipals 2023: coincideixen amb la premsa i la Viquipèdia (PP 50.163; ERC-AM 6.848; BComúP-C 6.301; GBeC-MCat 5.499). Ple 18-4-2-2-1.
  - Generals 2023: coincideixen amb l'Interior al municipi per al PSC (40.090), el PP (16.405), ERC (9.515), Vox (7.906), Junts (5.127), la CUP (1.394), els nuls (640) i els blancs (824). Sumar: 15.237 a la Generalitat i 15.226 a l'Interior (+11, l'avís conegut). Es fa servir la Generalitat a totes les convocatòries.
- **Espais:** ERC-A-MES-AM (2015) → coalició Guanyem - ERC - Avancem - MES - AM (2019, espai propi `GER`, no desglossable) → ERC-AM (2023). Guanyem Badalona en Comú (2015, Badalona en Comú; 2023, GBeC - Municipalistes de Catalunya) = espai propi `GBE`. ICV-EUiA (2015) → Badalona en Comú Podem (2019, 2023) = Comuns. CiU → Junts per Catalunya - Badalona (2019) → Junts - Compromís Municipal (2023). Valents, Badalona Suma - Ara Pacte Local, FNC (2023), Tú Eres Badalona i AGT (2019), Fem Badalona, RED i Llei (2015) → llistes locals. PDeCAT → Altres.

## Model exploratori v1.0 · Badalona

- Fórmula: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`.
- **Calibratge amb l'històric de Badalona** (ràtios M/G 2015 · 2019 · 2023 i pendents entre parells 2015→2019 i 2019→2023):

| Espai | Ràtio M/G | Pendents | β |
|---|---|---|---|
| PP | 2,32 · 5,82 · 3,35 | −0,41 · 1,78 (efecte Albiol) | **0,3** |
| PSC | 0,71 · 0,68 · 0,36 | 0,63 · −0,46 | **0,3** |
| ERC | 1,11 · coalició · 0,79 | no calculables (2019 amb Guanyem) | **0,3** |
| Comuns | 0,22 · 0,45 · 0,45 | −0,16 · 0,45 | **0,4** |
| Junts | 1,15 · 0,94 · 0,92 | 1,91 | **0,7** |
| Vox | – · 0,10 · 0,17 | 0,10 · 0,24 | **0,2** |

  Al 29N Albiol és el cap de llista del PP per Barcelona: part de la pujada del PP a Badalona serà el mateix vot personal que ja és a la base municipal. Per això el β del PP es manté baix.
- **Canvis del motor respecte de Roses:**
  1. Ple de 27, majoria 14, igual que el 2023 (desapareix la comparació «vots de 2023 en un ple de 21»).
  2. Indicadors propis: regidors d'ERC; **% d'escenaris amb ERC sota el 5%**; % amb majoria absoluta del PP; % amb majoria alternativa amb ERC (PSC + ERC + Comuns + Guanyem, amb Junts o sense, ≥ 14); posició d'ERC entre les llistes. Desapareixen «ERC primera força» i «alcaldia assegurada», que no tenen sentit amb el PP al 55%.
  3. Simulació: σ ERC 2,0 (ERC al 7%); PSC = −0,4 × error d'ERC + N(0; 2,0); **PP N(0; 4,0)**; Aliança N(0; 1,5).
  4. Nou paràmetre **efecte Albiol** (`ppEffect`): punts que guanya o perd el PP sobre la base de 2023, repartits en proporció al vot de la resta. Escenaris guardats: −5 i −10.
  5. Guanyem amb percentatge fix (6,11%; no té equivalent a les generals). Cs i CUP no es presenten: surten i es renormalitza.
  6. Efecte Montornès: es pren primer de PSC, Comuns i Guanyem (fins al 50% del seu vot).
  7. Aliança Catalana al **2%** (valor del model, pendent de validar; Parlament 2024 a Badalona: 1,8%), presa de cada espai en proporció a pes × vot. Pesos orientats per les correlacions per seccions (n = 149) d'AC al Parlament 2024 amb les municipals de 2023: Junts 0,35 (+0,68) · ERC 0,2 (+0,61) · Guanyem 0,15 (+0,68) · PP 0,1 (−0,58) · Vox 0,1 (−0,41) · PSC 0,03 (−0,54) · Comuns 0,03 (+0,43). Els pesos de PP i Vox són de criteri.
- **Altres hipòtesis:** Podemos dins ERC al 29N 2,8 punts (5,1% a les europees 2024, 55% dins ERC; es trasllada als Comuns); 836 exvotants de la CUP dins ERC (60% dels 1.394 del 23J); llistes locals 1,32% (2023); votants municipals = 90% dels de les generals (0,82 · 0,85 · 0,92).
- **Prova cap enrere** (abans de normalitzar): PP −5,9 (2019) i −15,0 (2023); PSC −3,1 i +8,8; Junts +1,8 i +0,2; Comuns +0,2 (2023). ERC, de 2015 a 2023: +3,3. El model no veu l'efecte Albiol.
- **Referència 23J amb els valors per defecte:** ERC 7,3%, **2 regidors** (forquilla 0–3; 0 regidors en el 12% dels escenaris per quedar sota el 5%); PP 54,8%, 18 (16–19), majoria absoluta en el 100%; PSC 4, Comuns 2, Guanyem 1; Junts (4,5%), AC (2%) i Vox (1,3%) sense regidors. PSC + ERC + Comuns + Guanyem: 9. ERC és la tercera força, a 0,4 punts dels Comuns. Per al tercer regidor li falten uns 1,6 punts.
- **Sensibilitat clau:** amb efecte Montornès +2, ERC 3 regidors i sota el 5% només en l'1,5%. Amb Albiol −5, PP 16 i ERC sota el 5% en el 7%. Amb Albiol −10 (PP 44,8%), PP 14 i majoria absoluta en el 73%; majoria alternativa en el 23%. El PP només baixa de 14 amb uns −12 punts (≈ 43%): el vot de les llistes sota el 5% (Junts, Vox, AC, locals) li dona marge. Amb AC al 6%, ERC baixa al 6,8% i queda sota el 5% en el 17%.

## Model v1.1 · relleu de Dolors Sabater (29/11/2026)

- Nou paràmetre `sabaterVotes` = 2.500: vots que passen de Guanyem a ERC. Es converteixen a punts sobre els vàlids municipals estimats (amb la referència del 23J, 2,82 punts) i s'apliquen després de fixar Guanyem i abans d'Aliança. No poden superar el vot de Guanyem.
- 2.500 vots són el 45% dels 5.499 vots de Guanyem de 2023. Dolors Sabater n'ha estat la cap de llista des del 2015 (alcaldessa 2015-2018).
- **Referència 23J amb v1.1:** ERC 10,1%, **3 regidors** (forquilla 2–4); per sota del 5% en el 0,6% dels escenaris (abans, 12%). Guanyem 3,2%: **perd el regidor**. Ple: PP 18, PSC 4, ERC 3, Comuns 2. PSC + ERC + Comuns + Guanyem continuen sumant 9 (el regidor passa de Guanyem a ERC). ERC queda a 4,5 punts del PSC i a 3,1 per davant dels Comuns; per al quart regidor li falten uns 1,9 punts.
- Sensibilitat: amb 1.000 vots, ERC 8,4% (2 regidors) i Guanyem 4,9%, ja sota el 5%; amb 1.500, ERC 9,0% i 3 regidors. **El 2023 Guanyem va superar la barrera per només uns 1.000 vots.**
- L'escenari v1.0 (sense efecte Sabater) es manté com a escenari guardat al Scenario Lab.

## Model v1.2 · revisió amb els resultats del 29N (30/11/2026)

- Resultats del 29N a Badalona (Ministeri, 100% escrutat): PSC 32,4%, PP 22,9% (Albiol cap de llista per Barcelona), ERC + Podem 17,3%, Vox 10,2%, Comuns - Front Ampli 8,1%, Junts 4,5%; participació 77,3%.
- **Amb la v1.1**, aquests resultats donaven PP 57,4% i **19 regidors (18–20)**, i PSC 12,3% i 4 (3–5). La pujada del PP a les generals (+6,3 punts, amb β 0,3 → +1,9) se sumava a una base municipal que ja contenia el vot personal d'Albiol.
- Canvis (decisió de l'equip):
  1. **β PP 0,3 → 0.** El vot municipal del PP ja no es mou amb les generals.
  2. **Aliança Catalana 2% → 4%**, per sota de la barrera (absorbeix vot sense entrar al ple), i **pes del PP 0,1 → 0,25**.
  3. **Nou paràmetre `pscReturn` = 3,5 punts**: vot que passa del PP al PSC (votants socialistes que el 2023 van votar Albiol). Amb el 29N, uns 3.800 vots.
- **Resultat amb el 29N (v1.2):** PP 51,2%, **18 regidors (16–19)**, majoria absoluta en el 100% dels escenaris; PSC 16,0%, **5 (4–6)**; ERC 11,0%, **3 (2–4)**, per sota del 5% en el 0,1%; Comuns 5,3%, 1 (0–2); Guanyem 3,9%, Junts 4,1%, AC 4,0% (0–2) i Vox 1,8%, sense regidors. PSC + ERC + Comuns + Guanyem: 9 (8–11). **ERC és a només 0,3 punts del quart regidor** i a 5,0 punts del PSC.
- El retorn al PSC s'ha fixat perquè el resultat s'acosti al criteri de l'equip (PSC 5, Albiol 17–18): és una hipòtesi política, no una estimació a partir de dades. Amb 3 punts el PP queda a 18 (16–19) i el PSC a 5 (4–6); amb 4, el PP al 50,7%.
- La σ del PP (4 punts) afecta poc la forquilla del PP: com que té més de la meitat del vot, la renormalització en dilueix l'efecte (una pertorbació de 4 punts en queda en uns 1,7). La forquilla depèn sobretot del vot que es perd en llistes sota el 5% (Junts, Guanyem, AC, Vox i locals: un 15%). No s'ha canviat.
- Els escenaris v1.1 i v1.0 es mantenen com a escenaris guardats al Scenario Lab.

## Validació feta (29/11/2026)

- 28 tests del motor (v1.2): plens de 2015, 2019 i 2023 llista per llista i per espai; Junts 2023 sota la barrera; vàlids quadrats a totes les eleccions (excepte l'avís de G2015); model neutre = municipals 2023 exactes; β; Aliança, efecte Montornès, efecte Albiol, retorn al PSC i relleu de Sabater conserven el total i surten d'on diuen; ajustos del 29N només a dades introduïdes; posició d'ERC i distància al regidor següent; simulació reproduïble i indicadors coherents; validació de CSV i JSON.
- Revisió visual de les sis pàgines a 1440 px (clar) i 390 px (fosc), sense errors de JavaScript.

## Pendent

| Element | Necessita |
|---|---|
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) |
| Percentatge i pesos d'Aliança Catalana | Validació de l'equip; idealment, una enquesta municipal |
| Calibrar l'efecte Albiol, l'efecte Montornès i el relleu de Sabater | Enquesta municipal |
| Escenari ERC + Guanyem (coalició com el 2019) | Decisió de l'equip; ara cal fer-ho a mà (Guanyem no es presenta + pes a ERC) |
| Prioritat de seccions | Classificació de l'equip (`private/sections-priority.json`, fora del repositori) |
| Comparador d'escenaris, exportació PDF | Desenvolupament (R2), compartit amb els altres productes |
