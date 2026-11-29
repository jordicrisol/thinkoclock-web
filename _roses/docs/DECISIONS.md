# Registre de decisions · ROSES 2027

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació; base directa: MANRESA 2027, ja centrada en ERC) calibrada per a Roses. Client: ERC - SOM Roses (cap de llista: Joan Plana). El producte es llegeix des d'ERC-SOM: regidors, primera força, alcaldia i majories.

## Decisions del client (29/11/2026)

| Decisió | Què implica |
|---|---|
| Publicar a thinkoclock.eu/roses2027, xifrat amb contrasenya | GitHub Pages; xifratge al navegador (AES-256-GCM, PBKDF2 600.000 iteracions). Sense usuaris ni revocació: qui tingui la contrasenya hi té accés per sempre. La contrasenya no es desa al repositori. |
| Codi dins de `thinkoclock-web` (repositori públic), carpeta `_roses` | El codi, les dades oficials, aquest registre i les hipòtesis són visibles a GitHub. El mateix repositori conté productes per a altres clients (PSC Viladecans i Granollers, ERC Manresa): no s'hi comparteixen dades internes ni hipòtesis entre clients. |
| Candidatures 2027 | Es presenten ERC-SOM, PSC (Josep Maria Martínez), Junts per Roses, Lliures per Roses - Ara Pacte Local, Vox, PP i Aliança Catalana. **Gent del Poble no es presenta.** Tampoc Comuns, CUP ni Cs. |
| Efecte Plana | **+4 punts** a ERC-SOM, presos primer de Junts i PSC (màx. el 50% del seu vot). Plana ja era alcalde i cap de llista el 2023: s'afegeix a l'efecte que ja és a la base. |
| Aliança Catalana | 9% dels vàlids (Parlament 2024 a Roses: 9,1%). |

Recomanació, com a Viladecans i Manresa: Cloudflare Pages + Access i un repositori privat abans d'ampliar el nombre d'usuaris.

## Mida del ple: 21 regidors

Roses va superar els 20.000 habitants al padró de l'1 de gener de 2025 (INE: 20.365). LOREG art. 179: de 20.001 a 50.000 habitants, 21 regidors (majoria 11). La xifra que compta és la del padró vigent a la convocatòria (1/1/2026, Reial decret de final de 2026). **Pendent de confirmar** quan es publiqui. Els plens de 2015, 2019 i 2023 van ser de 17; el 2011, de 21. `SEATS`, `MAJ` i `SEATS_2023` són a `src/data/families.ts`: si la xifra queda per sota de 20.001, cal posar `SEATS = 17`, `MAJ = 9` i revisar textos i tests.

Comparacions amb 2023: el producte mostra el ple oficial (17) i els vots de 2023 repartits en 21 (ERC-SOM 5, PSC 5, Junts 3, Lliures 2, Gent del Poble 2, Vox 2, PP 2). Els «+/−» de regidors es calculen contra aquesta segona base.

## Dades (agent `_dades-electorals`, petició `roses`, 29/11/2026)

- 51 convocatòries des de 1977; 11 seccions censals amb la mateixa codificació de 2015 a 2024. Geometries INE 2023, 2024 i 2026 (13 polígons: 11 seccions + 01-000 i 02-000 sense electors).
- **Coherència interna:** totes les convocatòries quadren (candidatures + blancs = vàlids; suma de seccions = municipi). El D'Hondt reprodueix els plens de 2007, 2011 (21), 2015, 2019 i 2023 llista per llista.
- **Contrast extern:**
  - Municipals 2023: idèntiques al resum de l'Ajuntament (6.053 vàlids, 71 nuls, 93 blancs; ERC-SOM 1.437, PSC 1.316: 121 vots). Ple 4-4-3-2-2-1-1 (3Cat). El cens de la Generalitat (12.332) inclou els residents a l'estranger; l'Ajuntament en publica 11.441.
  - Generals 2023: idèntiques a l'Interior al municipi (6.640 votants, 78 nuls, 59 blancs; PSC 2.155, PP 1.149, Vox 903, Junts 799, ERC 682).
- **Espais:** CiU → Junts per Roses (2019, JxCAT - JUNTS) → Junts per Roses - Compromís Municipal (CM, 2023). Lliures (2019) i Lliures per Roses - Ara Pacte Local (2023) = espai propi, amb PDeCAT a les generals 2023 i al Parlament 2021. Gent del Poble de Roses (- Tots Empordà el 2023) = espai propi. Som Identitaris (2019) → Altres. Unió Municipal de Catalunya, Plataforma Cívica i Rosincs - Entesa (2015) → llistes locals. Comuns i CUP sense llista municipal mai.

## Model exploratori v1.0 · Roses

- Fórmula: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`.
- **Calibratge amb l'històric de Roses** (pendents entre parells 2015→2019 i 2019→2023, ràtios M/G 2015 · 2019 · 2023):

| Espai | Pendents | Ràtio M/G | β |
|---|---|---|---|
| ERC | 0,40 · −0,20 | 1,32 · 0,99 · 2,28 | **0,2** |
| Junts | 0,72 · 7,50 (inestable: el 2023 l'espai es divideix en Junts i Lliures) | 1,49 · 1,67 · 1,21 | **0,5** |
| PSC | 0,63 · 0,37 | 0,88 · 0,81 · 0,66 | **0,45** |
| PP | 0,60 · 0,13 | 0,81 · 1,17 · 0,46 | **0,35** |
| Vox | 1,11 (2023) | – · – · 0,62 | **0,8** |

- **Canvis del motor respecte de Manresa:**
  1. Ple de 21 (`SEATS`), majoria 11 (`MAJ`); plens històrics a 17 (`SEATS_2023`).
  2. Rival: PSC (`RIVAL`), segona força el 2023 a 121 vots. Simulació: σ ERC 3,0; PSC = −0,6 × error d'ERC + N(0; 2,0); Aliança N(0; 2,5).
  3. Coalicions de referència: PSC + Junts (pacte actual sense Gent del Poble), PSC + Junts + Lliures, ERC + Junts, ERC + Junts + Lliures, ERC + PSC, Junts + Lliures + PP + Vox + AC.
  4. Gent del Poble no es presenta: el 10% del seu vot de 2023 va a Aliança i la resta a ERC-SOM, PSC, Junts i Lliures en proporció al vot de cadascú (pesos modificables). **Hipòtesi del model, pendent de validar per l'equip.** És el vot alliberat més gran (9,6%, 584 vots): suma uns 3,4 punts a ERC-SOM.
  5. Comuns i CUP: ràtio 0 (mai han tingut llista municipal; el seu vot municipal ja és a la base). Cs no es presenta: surt i es renormalitza.
  6. Aliança Catalana arriba al 9% prenent de cada espai en proporció a pes × vot. Pesos de criteri orientats per les correlacions per seccions (n = 11) d'AC al Parlament 2024 amb les municipals de 2023: Lliures 0,4 (+0,53) · Junts 0,3 (+0,18) · Vox 0,25 (−0,05) · ERC 0,15 (−0,10) · PP 0,1 (−0,34) · PSC 0,05 (−0,70). Amb la referència del 23J, AC pren uns 1,8 punts a ERC-SOM.
- **Altres hipòtesis:** Lliures 10,29% abans de les pèrdues cap a AC; Podemos dins ERC al 29N 1,4 punts (Podemos 2,5% a les europees 2024); 60 exvotants de la CUP dins ERC (60% dels 101 del 23J); sense llistes locals; votants municipals = 91% dels de les generals (observat 0,90–0,92).
- **Prova cap enrere:** error d'ERC −1,6 (2019) i −4,5 (2023); Junts +0,7 i +6,6; PSC −1,1 i +1,0. Avantatge ERC–PSC: −0,5 punts el 2019 i −5,5 el 2023 (el model no veu l'efecte Plana ni la divisió de l'espai convergent).
- **Referència 23J amb els valors per defecte:** ERC-SOM 29,3%, **7 regidors** (forquilla 6–8); PSC 5, Junts 3, Lliures 2, Aliança 2, PP 1, Vox 1. ERC-SOM primera força (+7,5 punts sobre el PSC) en el 93% dels escenaris. PSC + Junts: 8; amb Lliures, 10 (≥ 11 en el 16%). ERC-SOM + Junts + Lliures ≥ 11 en el 90%; ERC-SOM + PSC en el 99%. Alcaldia de Plana assegurada aritmèticament en el 83%.
- **Sensibilitat clau:** sense l'efecte Plana addicional, ERC-SOM i PSC empaten a 6 regidors, ERC-SOM és primera en el 59% dels escenaris i l'alcaldia assegurada baixa al 40%. Amb Aliança al 13%: ERC-SOM 7, AC 3, alcaldia assegurada en el 92%. Sense Aliança: PSC + Junts + Lliures arriben a 11 en el 56% i l'alcaldia assegurada baixa al 44%.

## Validació feta (29/11/2026)

- 27 tests del motor: plens de 2015, 2019 i 2023 llista per llista (17); vots de 2023 en un ple de 21; model neutre = municipals 2023 exactes; repartiment de Gent del Poble, Aliança i efecte Plana (conserven el total i surten d'on diuen); Comuns i CUP sense vot afegit; distància al regidor següent; simulació reproduïble; validació de CSV i JSON.
- Revisió visual de les sis pàgines a 1440 px (clar) i 390 px (fosc).

## Pendent

| Element | Necessita |
|---|---|
| Xifra oficial de població a 1/1/2026 | BOE (desembre 2026): confirma el ple de 21 |
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) |
| Repartiment del vot de Gent del Poble i pesos d'Aliança | Validació de l'equip; idealment, l'enquesta municipal en curs |
| Calibrar l'efecte Plana (+4) | Enquesta municipal |
| Cap de llista de Junts | Confirmació |
| Prioritat de seccions | Classificació de l'equip (`private/sections-priority.json`, fora del repositori) |
| Comparador d'escenaris, exportació PDF | Desenvolupament (R2), compartit amb Viladecans i Manresa |
