# Registre de decisions · GRANOLLERS 2027

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Granollers.

## Decisions del client (28/11/2026)

| Decisió | Què implica |
|---|---|
| Publicar a thinkoclock.eu/granollers2027, xifrat amb contrasenya | GitHub Pages; xifratge al navegador (AES-256-GCM, PBKDF2 600.000 iteracions). Sense usuaris ni revocació: qui tingui la contrasenya hi té accés per sempre. La contrasenya no es desa al repositori. |
| Codi dins de `thinkoclock-web` (repositori públic) | El codi i les dades oficials són visibles; també aquest registre i les hipòtesis. |
| Candidatures 2027 | Es presenten PSC, ERC, Junts per Granollers, PP, Vox, Primàries Granollers, CUP-Amunt, Comuns i Aliança Catalana. Cs no. |
| Efecte Barnusell | +1 punt al PSC, pres primer d'ERC i Junts (màx. el 50% del seu vot). Alba Barnusell ja era cap de llista el 2023: el seu efecte de 2023 ja és a la base. |

La recomanació de VILADECANS 2027 també s'aplica aquí: Cloudflare Pages + Access i un repositori privat abans d'ampliar el nombre d'usuaris.

## Dades (agent `_dades-electorals`, petició `granollers`, 28/11/2026)

- 51 convocatòries des de 1977; 35 seccions censals, amb la mateixa codificació de 2015 a 2024. Geometries INE 2023, 2024 i 2026 (39 polígons: 35 seccions + 4 zones X-000 sense electors).
- **Coherència interna:** en les 11 convocatòries que fa servir el producte, la suma de seccions coincideix amb el total municipal per a cada candidatura i el cens. El D'Hondt reprodueix els plens de 2015 (13-4-3-2-2-1), 2019 (14-4-4-2-1) i 2023 (13-4-3-2-2-1).
- **Contrast extern:**
  - Municipals 2015 i 2019: idèntiques a les actes publicades per l'Ajuntament.
  - Generals 2015 i 2019N: idèntiques a les dades publicades per l'Ajuntament.
  - Generals 2023: idèntiques a l'escrutini de l'Interior a la nit (29.313 votants; CUP 690).
  - Municipals 2023: el dossier dona l'escrutini definitiu. El recompte de la nit de l'Ajuntament donava 4–7 vots menys per candidatura (PSC 9.237 davant 9.241); el repartiment de regidors és el mateix.
  - Generals 2015: la font de participació dona 1 vot vàlid menys que la suma de candidatures i blancs.
- **Generals 2023 de la Generalitat (sense vot exterior)**, a diferència de Viladecans, on es van fer servir les de l'Interior. Motiu: coherència amb tota la sèrie i amb el recompte de la nit del 29N, que tampoc inclou el vot exterior.
- **Espais:** Primàries (2019 i 2023) és un espai propi (`PRI`), amb regidors. Ganemos (2015) i Podemos (2019) van als Comuns. Front Republicà (2019A), PDeCAT, Unió, Vox-PFiV (2015) i PFiV van a Altres. Llistes locals sense regidors: Som! Granollers (2019); Tria, Valents, País con Gestores i 3e (2023).

## Model exploratori v1.0 · Granollers

- Fórmula: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`.
- **Calibratge amb l'històric de Granollers** (pendents entre parells 2015→2019 i 2019→2023, i ràtios M/G):

| Espai | Pendents | Ràtio M/G (2015 · 2019 · 2023) | β |
|---|---|---|---|
| PSC | −0,02 · −0,16 | 2,44 · 1,67 · 1,06 | **0,05** |
| ERC | 0,39 · 0,27 | 0,80 · 0,64 · 0,98 | **0,30** |
| Junts | 0,72 · 1,19 | 0,99 · 1,07 · 1,06 | **0,90** |
| Comuns | 0,22 · 1,15 | 0,33 · 0,40 · 0,31 | **0,35** (ràtio estable) |
| PP | 0,42 · 0,42 | 0,53 · 0,68 · 0,51 | **0,45** |
| Vox | només 2023 | 0,80 | **0,80** |
| CUP | vot municipal estable | 2,06 (2023) | **0,05** |

- **Canvis del motor respecte de Viladecans:**
  1. Espai `PRI` (Primàries): percentatge fix (6,75%) que opta a regidors.
  2. Aliança Catalana: percentatge fix (3,4%, Parlament 2024) quan no té candidatura a les generals introduïdes; si en té, ràtio × vot general.
  3. Un espai amb llista municipal el 2023 però sense candidatura al 29N (la CUP) es manté al nivell de 2023 (Δ = 0), en comptes de tractar l'absència com una caiguda.
  4. Les dades del ple de 2023 (escons, PP + Vox) es calculen des de les dades oficials, no s'escriuen a mà.
  5. L'indicador de majoria mostra també el marge quan el PSC la supera.
- **Hipòtesis:** efecte Barnusell +1; Podemos dins ERC 2,2 punts (Podemos 3,9% a Granollers a les europees 2024; mateixa proporció que al model de referència: 3 punts per un 5,3%); 414 exvotants de la CUP dins ERC (60% dels 690 del 23J); llistes locals 5,1%; votants municipals = 78% dels de les generals (observat 0,77–0,82).
- **Prova cap enrere:** amb l'oferta local coneguda, l'error del PSC és de +0,7 punts (2019) i +0,3 (2023). Si es fixa l'oferta local a la de l'elecció anterior, l'error arriba a +4,6 i +6,2 punts. A Granollers la incertesa és sobretot l'oferta local, per això Primàries, AC i llistes locals són hipòtesis explícites.
- **Monte Carlo:** σ PSC 3,0 (Viladecans 3,5); la resta de paràmetres, iguals. Llavor 20261129.
- **Referència 23J amb els valors per defecte:** PSC 41,1%, 14 regidors (forquilla 12–15), 83% dels escenaris amb majoria. ERC 3, Junts 3, Primàries 2, PP 2, Vox 1. La CUP (4,8%) i AC (3,3%) queden per sota del 5%.

## Validació feta (28/11/2026)

- 22 tests del motor: plens de 2015, 2019 i 2023 llista per llista; model neutre = municipals 2023 exactes; CUP mantinguda sense candidatura al 29N; Primàries i AC amb escons quan superen la barrera; simulació reproduïble; validació de CSV i JSON.
- Revisió visual de les sis pàgines a 1440 px i 390 px.

## Pendent

| Element | Necessita |
|---|---|
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) |
| Calibrar l'efecte Barnusell i Primàries | Enquesta municipal (DiBA o pròpia) |
| Prioritat de seccions | Classificació de l'equip (`private/sections-priority.json`) |
| Comparador d'escenaris, exportació PDF | Desenvolupament (R2), compartit amb Viladecans |
