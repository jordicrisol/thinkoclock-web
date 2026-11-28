# Registre de decisions · MANRESA 2027

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Manresa. Client: ERC Manresa (alcalde Marc Aloy). El producte es llegeix des d'ERC: regidors, primera força, alcaldia i majories.

## Decisions del client (28/11/2026)

| Decisió | Què implica |
|---|---|
| Publicar a thinkoclock.eu/manresa2027, xifrat amb contrasenya | GitHub Pages; xifratge al navegador (AES-256-GCM, PBKDF2 600.000 iteracions). Sense usuaris ni revocació: qui tingui la contrasenya hi té accés per sempre. La contrasenya no es desa al repositori. |
| Codi dins de `thinkoclock-web` (repositori públic), carpeta `_manresa` | El codi, les dades oficials, aquest registre i les hipòtesis són visibles a GitHub. El mateix repositori conté productes per al PSC (Viladecans, Granollers): no s'hi comparteixen dades internes ni hipòtesis entre clients. |
| Candidatures 2027 | Es presenten ERC, Junts + Avenç Nacionalista (Bacardit–Perramon, «Pacte de la Llum»), PSC, Fem Manresa-CUP, Impulsem (en solitari), FNC (sense Perramon), Aliança Catalana, Vox i PP. No es presenten Comuns ni Cs. |
| Efecte Aloy | +2 punts a ERC, presos primer de Junts i PSC (màx. el 50% del seu vot). Aloy ja era cap de llista el 2019 i el 2023: el seu efecte d'aleshores ja és a la base. |
| Aliança Catalana | «Molt forta»: 14% dels vàlids (Parlament 2024 a Manresa: 9,42%). |

Recomanació, com a Viladecans: Cloudflare Pages + Access i un repositori privat abans d'ampliar el nombre d'usuaris.

## Dades (agent `_dades-electorals`, petició `manresa`, 28/11/2026)

- 51 convocatòries des de 1977; 52 seccions censals amb la mateixa codificació de 2019 a 2024 (cens de 02-012 +11% i 05-001 −8% entre 2019 i 2023; mediana 2,6%). Geometries INE 2023, 2024 i 2026 (58 polígons: 52 seccions + 6 zones X-000 sense electors).
- **Coherència interna:** a les 11 convocatòries que fa servir el producte (M2015, M2019, M2023, G2015, G2016, G2019A, G2019N, G2023, P2021, P2024, E2024), la suma de seccions coincideix vot a vot amb el total municipal (cens, votants, nuls, blancs i cada candidatura). El D'Hondt reprodueix els plens de 2015 (9-7-3-3-2-1), 2019 (8-8-4-3-2) i 2023 (7-6-4-3-2-2-1).
- **Contrast extern:**
  - Municipals 2019: idèntiques a l'escrutini definitiu (ERC 9.119, Junts per Manresa 9.109; NacióManresa).
  - Municipals 2023: ERC 23,7% i 7 regidors, Junts 6 (3Cat).
  - Generals 2023: l'Interior (amb vot exterior) dona entre 1 i 34 vots més per candidatura (PSC 9.980 davant 9.946; votants 32.162 davant 32.071).
  - Generals 2015: la font de participació dona 3 vots vàlids menys que la suma de candidatures i blancs.
- **Generals 2023 de la Generalitat (sense vot exterior)**, com a Granollers: coherència amb la sèrie i amb el recompte de la nit del 29N.
- **Espais:** CiU → JxCat → Junts per Manresa (2019, sigles JxCAT - JUNTS) → CM (2023). Impulsem (ARA PL, 2023) amb PDeCAT a les generals 2023 i al Parlament 2021. FNC propi. Fem Manresa = CUP. ICV, Manresa en Comú, Podemos i Sumar → Comuns. Democràcia Municipal i Millor Manresa (2015) i Primàries (2019) → llistes locals. PxC, Unió, Front Republicà → Altres.

## Model exploratori v1.0 · Manresa

- Fórmula: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`.
- **Calibratge amb l'històric de Manresa** (pendents entre parells 2015→2019 i 2019→2023, i ràtios M/G 2015 · 2019 · 2023):

| Espai | Pendents | Ràtio M/G | β |
|---|---|---|---|
| ERC | 0,56 · 0,30 | 1,06 · 0,91 · 1,48 | **0,35** |
| Junts | 0,19 · 6,05 (inestable: el 2023 l'espai es divideix en Junts, Impulsem i FNC) | 1,21 · 1,51 · 1,16 | **0,5** |
| PSC | 0,77 · −0,02 | 0,79 · 0,79 · 0,46 | **0,15** |
| PP | 0,46 · 0,38 | 0,56 · 0,70 · 0,51 | **0,4** |
| Vox | 0,43 · 1,11 | – · 0,43 · 0,83 | **0,8** |
| CUP | vot municipal estable (10,9 · 10,1 · 9,6) | 2,14 (2023) | **0,05** |

- **Canvis del motor respecte de Granollers:**
  1. Focus en ERC (`FOCUS`) i Junts com a rival (`RIVAL`). Indicadors: regidors d'ERC, % d'escenaris amb ERC primera força, % amb cada coalició ≥ 13, i alcaldia assegurada aritmèticament (cap majoria sense ERC i ERC primera força o dins d'una majoria; LOREG art. 196).
  2. Coalicions de referència a `families.ts`: govern actual (ERC + PSC + Impulsem), ERC + PSC + Fem-CUP, ERC + Junts, Junts + Impulsem + AC + FNC + PP + Vox, Junts + PSC + Impulsem.
  3. Comuns no es presenten: el seu vot projectat va a ERC, PSC i Fem-CUP en proporció al vot de cadascú.
  4. Vot del FNC de 2023: 40% a Junts (Perramon), 45% a Aliança, 15% es queda al FNC. **Hipòtesi del model, pendent de validar per l'equip.**
  5. Aliança Catalana arriba al % fixat prenent de cada espai en proporció a pes × vot. Pesos = coeficients positius d'una regressió per seccions (n = 52) d'AC al Parlament 2024 sobre les municipals de 2023: Impulsem 0,4 · Vox 0,35 · Junts 0,25 · ERC 0,2 · PSC 0,1 · PP i Fem-CUP 0. Correlacions simples: Junts +0,66, Impulsem +0,68, FNC +0,65, ERC +0,08, PSC −0,61. Amb la referència del 23J, AC pren 3,5 punts a Junts, 3,2 a ERC, 2,2 a Impulsem, 1,3 a Vox i 1,0 al PSC. **El pes d'ERC és el paràmetre més sensible per al client.**
  6. Simulació: σ ERC 3,0; Junts = −0,6 × error d'ERC + N(0; 2,0); Aliança N(0; 3,0).
- **Altres hipòtesis:** Impulsem 8,74% abans de les pèrdues cap a AC; Podemos dins ERC al 29N 1,8 punts (Podemos 3,2% a les europees 2024); 851 exvotants de la CUP dins ERC (60% dels 1.419 del 23J); sense llistes locals; votants municipals = 80% dels de les generals (observat 0,79–0,82).
- **Prova cap enrere** (oferta local coneguda): error d'ERC +1,0 (2019) i −3,5 (2023); Junts +1,3 i +4,2; PSC −1,9 i +0,3. L'avantatge ERC–Junts: −0,3 punts el 2019 i −7,7 el 2023 (el model no veu la divisió de l'espai convergent).
- **Referència 23J amb els valors per defecte:** ERC 24,6%, 7 regidors (forquilla 6–8); Junts 5, Aliança 4, PSC 4, Fem-CUP 3, Impulsem 2; Vox (4,9%), PP (4,8%) i FNC (1,0%) queden fora. ERC primera força (+6,4 punts sobre Junts) en el 92% dels escenaris. Govern actual: 13 regidors, ≥ 13 en el 48% dels escenaris. ERC + PSC + Fem-CUP ≥ 13 en el 89%. Alcaldia d'ERC assegurada aritmèticament en el 88%.

## Validació feta (28/11/2026)

- 25 tests del motor: plens de 2015, 2019 i 2023 llista per llista; model neutre = municipals 2023 exactes; repartiment de Comuns, FNC i Aliança (conserven el total i surten d'on diuen); efecte Aloy; CUP mantinguda sense candidatura al 29N; distància al regidor següent; simulació reproduïble; validació de CSV i JSON.
- Revisió visual de les sis pàgines a 1440 px (clar) i 390 px (fosc).
- Pantalla de contrasenya provada en navegador real.

## Pendent

| Element | Necessita |
|---|---|
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) |
| Repartiment del vot del FNC i pesos d'Aliança | Validació de l'equip; idealment, enquesta municipal |
| Cap de llista del PSC | Confirmació (afecta el β i l'efecte candidat) |
| Calibrar l'efecte Aloy | Enquesta municipal (DiBA o pròpia) |
| Prioritat de seccions | Classificació de l'equip (`private/sections-priority.json`) |
| Comparador d'escenaris, exportació PDF | Desenvolupament (R2), compartit amb Viladecans |
