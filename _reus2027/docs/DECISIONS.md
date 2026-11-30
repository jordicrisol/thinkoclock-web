# REUS 2027 · Registre de decisions

Rèplica de ROSES 2027 (mateix motor, interfície i sistema de publicació; base: VILADECANS i MANRESA 2027) calibrada per a Reus. Client: ERC Reus (cap de llista 2027: Daniel Recasens). El producte es llegeix des d'ERC: regidors, primera força, alcaldia i majories (14 de 27).

## Dades (30/11/2026)

- Dossier de l'agent de dades (`_dades-electorals/municipis/reus`): 51 convocatòries des de 1977; 66 seccions censals amb la mateixa codificació de 2019 a 2024. Geometries INE 2023, 2024 i 2026 (76 polígons: 66 seccions + zones XX-000 sense electors).
- **Coherència interna:** totes les convocatòries importades quadren (candidatures + blancs = vàlids). El D'Hondt reprodueix els plens de 2015, 2019 i 2023 llista per llista (27 regidors).
- **29N:** escrutini provisional de l'Interior al 100% (recol·lector del 29N, 30/11/2026 a les 9:3x): PSC 16.462, ERC + Podem 11.167, PP 9.553, Vox 8.851, Junts 5.248, Sumar 2.261. Arriba al simulador per `dades29n/reus.json`.
- **Espais:** CiU → Junts per Reus (2019) → Junts per Reus - Compromís Municipal (CM, 2023). Ara Reus (A 2015 i 2019; ARA PL 2023) = espai propi. Reus en Moviment, Entre Veïns, Valents, Primàries, Denoureus, Movem Reus, Llista Unitària → llistes locals. Reus En Comú Podem i En Comú Guanyem → Comuns. PDeCAT i PxC → Altres.

## Model exploratori v1.0 · Reus

- Fórmula: `Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)`.
- **Calibratge amb l'històric de Reus** (pendents entre parells 2015→2019 i 2019→2023; generals 2015 = 20D, 2019 = 28A):

| Espai | Pendents | Ràtio M/G (2015 · 2019 · 2023) | β |
|---|---|---|---|
| ERC | 1,00 · 0,13 | 0,56 · 0,71 · 1,24 | **0,3** |
| Junts | −0,21 · 9,1 (inestable) | 1,41 · 1,97 · 1,41 | **0,6** |
| PSC | 0,49 · 0,61 | 0,85 · 0,75 · 0,70 | **0,55** |
| PP | 0,45 · 0,31 | 0,62 · 0,85 · 0,52 | **0,4** |
| Vox | 1,33 (2023) | – · 0,48 · 0,91 | **0,9** |
| Comuns | inestable | – · 0,40 · 0,28 | **0,3** |

- **Canvis del motor respecte de Roses:** ple de 27 (majoria 14), igual que el 2023; sense Gent del Poble ni Lliures; Ara Reus amb % fix; la CUP es presenta i, com que no concorre al 29N, manté el vot municipal de 2023; llistes locals petites amb % fix; Comuns amb β (tenen llista municipal); alcaldia d'ERC = ERC més votada, o en una majoria on és la força més gran, i sense majoria alternativa.
- **Coalicions de referència:** govern actual PSC + ERC + Ara Reus; ERC + PSC; ERC + Junts + Ara Reus (+ CUP); PSC + Junts (+ Ara Reus); Junts + PP + Vox + AC.
- **Hipòtesi de l'equip sobre la CUP (30/11/2026):** la CUP baixa al 3% i perd els 2 regidors; el vot que perd va meitat a ERC i meitat a Aliança (paràmetres `cupKeep` 3 i `cupToErc` 0,5). Amb el 29N, ERC passa de 5 a 6 regidors.
- **Hipòtesi de l'equip sobre Aliança (30/11/2026):** Aliança al 14% (5 regidors), amb vot pres sobretot de Junts, Vox i el PP: pesos Junts 0,6 · Vox 0,3 · PP 0,2 · ERC 0,05 · CUP 0,05 · Ara Reus 0,05 · PSC 0,02. Amb el 29N el ple queda PSC 7 · ERC 6 · Aliança 5 · Vox 3 · Junts 2 · PP 2 · Ara Reus 2.
- **Hipòtesis (provisionals, pendents de l'equip):** efecte Recasens 0; Aliança 4% (Parlament 2024: 3,99%); pesos d'AC Junts 0,35 · ERC 0,2 · CUP 0,15 · Vox 0,15 · Ara Reus 0,1 · PP 0,1 · PSC 0,05 (correlacions per seccions, n = 66: ERC +0,61, Junts +0,54, CUP +0,50, Ara −0,24, PP −0,21, PSC −0,52, Vox −0,60); Ara Reus 8,28%; llistes locals 7,6%; Podemos dins ERC 1,5 punts (europees 2024: 2,7%); 736 exvotants de la CUP dins ERC (60% de 1.227); votants municipals = 80% dels de les generals (observat 0,78–0,82).
- **Prova cap enrere:** error d'ERC −5,2 (2019) i −2,8 (2023); Junts −1,9 i +5,7; PSC +1,5 i −2,2. Avantatge PSC–ERC sobreestimat 6,6 punts el 2019 i 0,6 el 2023. El model tendeix a infravalorar ERC.
- **Referència 23J amb els valors per defecte:** PSC 8, ERC 5 (forquilla 4–6), Junts 4, Vox 3, Ara Reus 3, PP 2, CUP 2.
- **29N amb els valors per defecte:** ERC 16,0%, **5 regidors** (4–6); PSC 7 (21,0%), Junts 4, Vox 4, PP 3, CUP 2, Ara Reus 2. PSC primera força (+5,0 punts); ERC primera en el 16% dels escenaris. Govern actual 14 (≥ 14 en el 87%). ERC + Junts + Ara + CUP 13 (≥ 14 en el 29%). PSC + Junts + Ara 13 (40%).
- **Sensibilitat:** amb efecte Recasens +2, ERC 6 regidors, a 1,7 punts del PSC i primera en el 36%. Amb Aliança al 8%: AC 2 regidors, ERC 5, el govern actual ≥ 14 només en el 66%.

## Validació feta (30/11/2026)

- 25 tests del motor: plens de 2015, 2019 i 2023 (llista per llista i per espai); model neutre = municipals 2023 exactes; Cs, Aliança i efecte Recasens (conserven el total i surten d'on diuen); CUP sense candidatura al 29N; distància al regidor següent; simulació reproduïble; validació de CSV i JSON.

## Pendent

| Element | Necessita |
|---|---|
| Efecte Recasens, % d'Aliança i oferta local 2027 | Validació de l'equip d'ERC Reus (o enquesta) |
| Pesos d'Aliança | Validació de l'equip |
| Resultats per secció del 29N | Publicació de la Generalitat (l'agent de dades els recull) |
| Prioritat de seccions | Classificació de l'equip (`private/sections-priority.json`, fora del repositori) |
