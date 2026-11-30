# MOLLET 2027 · Registre de decisions

Rèplica de REUS 2027 i ROSES 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Mollet del Vallès. Client: ERC Mollet (cap de llista 2027: Sergi Suárez; EUiA dins la llista, sense coalició, segons l'equip). El producte es llegeix des d'ERC: regidors, posició, majoria absoluta del PSC i majories (13 de 25).

## Dades (30/11/2026)

- Dossier de l'agent de dades (`_dades-electorals/municipis/mollet-del-valles`): 51 convocatòries des de 1977; 31 seccions censals amb electors, amb la mateixa codificació de 2019 a 2024. Geometries INE 2023, 2024 i 2026 (34 polígons).
- **Coherència interna:** totes les convocatòries importades quadren excepte les generals 2015, amb una diferència de 3 vots a la font oficial (candidatures + blancs = 26.839; votants − nuls = 26.842). El D'Hondt reprodueix els plens de 2015, 2019 i 2023 llista per llista (25 regidors).
- **Espais:** Ara Mollet (2015), Ara Mollet ERC-MES (2019) i Ara Mollet - ERC - EUiA (2023) → ERC. Canviem Mollet - Entesa (2015), Mollet en Comú i Podemos (2019) i Mollet en Comú Podem (2023) → Comuns. CiU → Junts (2019) → Junts per Catalunya Mollet - Compromís Municipal (2023). CMM, Valents i Tots Junts per Mollet - Ara Pacte Local → llistes locals.
- **29N:** pendent de llegir l'escrutini de l'Interior per al municipi (cal el runner). Fins aleshores el simulador mostra la referència del 23J.

## Model exploratori v1.0 · Mollet

| Espai | Pendents | Ràtio M/G (2015 · 2019 · 2023) | β |
|---|---|---|---|
| ERC | 0,75 · 0,79 | 1,73 · 1,27 · 1,65 | **0,75** |
| PSC | 0,82 · 0,63 | 1,23 · 1,10 · 0,96 | **0,7** |
| Comuns | 0,21 · 2,45 (inestable) | 0,73 · 1,08 · 0,77 | **0,5** |
| Junts | 1,44 · −0,2 | 1,09 · 0,95 · 1,03 | **0,6** |
| PP | 0,43 · 0,34 | 0,67 · 0,96 · 0,57 | **0,4** |
| Vox | – (2023: ràtio 0,81) | | **0,8** |

- **Canvis del motor respecte de Reus:** ple de 25 (majoria 13); sense llista local amb escons (Ara Reus); l'efecte candidat pren vot de Comuns i PSC (competència d'ERC a l'esquerra); coalicions de referència: PSC sol, PSC + Comuns (majoria del mandat), PSC + ERC, ERC + Comuns + CUP, ERC + Comuns + Junts + CUP, Junts + PP + Vox + AC. El tercer indicador de la portada és el % d'escenaris sense majoria absoluta del PSC.
- **Hipòtesis (provisionals, pendents de l'equip):** efecte Suárez 0; Aliança 2% (Parlament 2024: 1,6%); pesos d'AC Junts 0,35 · ERC 0,2 · Vox 0,15 · PP 0,1 · CUP 0,1 · Comuns 0,05 · PSC 0,05 (correlacions per seccions, n = 31: ERC +0,39, Junts +0,26, Comuns +0,15, CUP +0,08, Vox −0,09, PSC −0,24, PP −0,41); llistes locals 4,4%; Podemos dins ERC 2,5 punts (europees 2024: 4,6%); 167 exvotants de la CUP dins ERC (60% de 278); votants municipals = 77% dels de les generals.
- **Prova cap enrere:** error d'ERC +0,6 (2019) i −1,2 (2023); PSC −0,4 i −3,0; Comuns −3,5 i +5,3. Distància ERC–PSC: error d'1,0 i 1,8 punts.
- **Referència 23J amb els valors per defecte:** PSC 13 (majoria absoluta en el 76% dels escenaris), ERC 5 (forquilla 3–6), Comuns 3, PP 2, Vox 2; Junts queda per sota del 5%. Sense Aliança: PSC 12, ERC 5, Comuns 3, PP 2, Vox 2, Junts 1.

## Pendent

| Element | Necessita |
|---|---|
| Resultat del 29N a Mollet | Runner encès una estona (lectura de l'Interior) o entrada manual al panell |
| Efecte Suárez, % d'Aliança i oferta local 2027 | Validació de l'equip d'ERC Mollet |
