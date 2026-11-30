# LLEIDA 2027 · Registre de decisions

Rèplica de MOLLET 2027 i REUS 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Lleida. Client: PSC de Lleida (cap de llista 2027: Fèlix Larrosa, alcalde; sense coalicions). El producte es llegeix des del PSC: regidors, primera posició, majoria absoluta i majories (14 de 27).

Només fa servir dades electorals públiques. Cap dada interna del client entra al repositori.

## Dades (30/11/2026)

- Dossier de l'agent de dades (`_dades-electorals/municipis/lleida`): 51 convocatòries des de 1977; 81 seccions censals amb electors, amb la mateixa codificació de 2019 a 2024. Geometries INE 2023, 2024 i 2026 (90 polígons: les 9 seccions XX-000 són territori sense electors).
- **Coherència interna:** totes les convocatòries importades quadren excepte les generals 2015, amb una diferència de 42 vots a la font oficial (candidatures + blancs vs votants − nuls). El D'Hondt reprodueix els plens de 2015, 2019 i 2023 llista per llista (27 regidors).
- **Espais:** PSC - Candidatura de Progrés (2015), PSC - Compromís per Lleida (2019), PSC - Units (2023) → PSC. ERC - Avancem (2015) i ERC - Acord Municipal (2019, 2023) → ERC. CiU → Junts per Catalunya - Lleida (2019) → Junts Lleida - Compromís Municipal (2023). Comú de Lleida (amb Podem el 2019) i Entesa per Lleida - ICV-EUiA (2015) → Comuns. Crida - CUP → CUP. Activem Lleida - Ara Pacte Local, Valents, Primàries i Ara Units → llistes locals. Escons en Blanc → Altres.
- **29N:** pendent de llegir l'escrutini de l'Interior per al municipi (INE 25120; cal el runner). Fins aleshores el simulador mostra la referència del 23J.

## Model exploratori v1.0 · Lleida

| Espai | Pendents (2015→19 · 2019→23) | Ràtio M/G (2015 · 2019 · 2023) | β |
|---|---|---|---|
| PSC | −0,17 · 0,29 | 1,61 · 1,10 · 0,79 | **0,3** |
| ERC | 1,15 · 0,62 | 0,71 · 0,89 · 1,19 | **0,8** |
| Junts | −1,14 · 2,07 (inestable) | 1,21 · 1,38 · 1,25 | **0,5** |
| PP | 0,32 · 0,85 | 0,57 · 0,88 · 0,86 | **0,6** |
| Vox | 0,46 · 1,17 | – · 0,40 · 0,83 | **0,8** |
| Comuns | 0,42 · 2,71 (inestable) | 0,65 · 0,84 · 0,56 | **0,4** |

- **Canvis del motor respecte de Mollet:** `FOCUS` = PSC i `RIVAL` = ERC; ple de 27 (majoria 14, hemicicle 6 + 9 + 12); l'efecte candidat (efecte Larrosa) pren vot d'ERC i Junts; coalicions de referència: PSC sol, PSC + ERC, PSC + Junts, PSC + ERC + Comuns, ERC + Junts + Comuns + CUP, Junts + PP + Vox + AC. El tercer indicador de la portada és el % d'escenaris amb el PSC a l'alcaldia i sense majoria alternativa. La geografia mostra el marge del PSC sobre la segona força de cada secció (PP, Junts o ERC segons el barri).
- **Hipòtesis de l'equip (30/11/2026):** Aliança 14%, per davant del PP i de Junts, i el PP per davant de Junts; pesos d'AC Junts 0,8 · PP 0,6 · ERC 0,1 · Vox 0,1 · CUP 0,05 · Comuns 0,05 · PSC 0,05 (les correlacions per seccions, n = 81, són Junts +0,40, CUP +0,30, Comuns +0,19, ERC +0,16, PP −0,19, PSC −0,33, Vox −0,42: el pes del PP és criteri de l'equip, no surt de les dades); vot útil dels Comuns cap al PSC 1,5 punts (nou paràmetre `usefulVote`: els Comuns queden sota el 5%). Amb la referència del 23J el ple queda PSC 10 · ERC 5 · AC 5 · PP 3 · Junts 2 · Vox 2.
- **Altres hipòtesis (provisionals):** efecte Larrosa 0; llistes sense regidors 6,5% (Activem Lleida 4,8%, Valents 1,0%, Escons en Blanc 0,7%); Podemos dins ERC 1,5 punts (europees 2024: 2,5%); 571 exvotants de la CUP dins ERC (60% de 952); votants municipals = 85% dels de les generals (2023).
- **Simulació:** σ PSC 3,0; ERC = −0,5 × error PSC + N(0; 2,0); σ Aliança 3,0.
- **Prova cap enrere:** error del PSC +2,1 (2019) i −0,6 (2023); ERC −4,4 i −2,8; Junts −2,2 i +3,0; PP −2,4 i −3,1. El model infravalora la llista municipal d'ERC.
- **Limitació coneguda:** el model no assigna escons a les llistes locals. Activem Lleida va quedar a 0,2 punts del 5% el 2023; si torna a ser a prop de la barrera, cal revisar-ho a mà.

## Pendent

| Element | Necessita |
|---|---|
| Resultat del 29N a Lleida | Runner encès una estona (lectura de l'Interior) o entrada manual al panell |
| Efecte Larrosa i oferta local 2027 | Validació de l'equip del PSC de Lleida |
| Aliança i vot útil amb el resultat del 29N | Revisar el calibratge quan es llegeixi el 29N de Lleida |
