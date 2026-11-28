# Agent de dades electorals municipals · Think O'Clock

Recull automàticament totes les dades electorals públiques d'un municipi de Catalunya (des de 1977, per municipi i per secció censal) i genera un dossier reutilitzable per construir productes com VILADECANS 2027.

## Com demanar un municipi

**Opció A (sense tocar codi):** a GitHub → *Actions* → *Dades electorals municipi* → *Run workflow* → escriure el nom del municipi tal com apareix a Dades Obertes de Catalunya (p. ex. `Manresa`, `Sant Boi de Llobregat`).

**Opció B:** afegir un fitxer `_dades-electorals/peticions/<municipi>.txt` amb el nom a la primera línia i fer push. La tasca es posa en marxa sola.

En un o dos minuts, el resultat apareix a `_dades-electorals/municipis/<slug>/`.

## Què genera

| Fitxer | Contingut |
|---|---|
| `INFORME.md` | Inventari de convocatòries, plens municipals, comprovacions de coherència, sigles per definir equivalències i dades que falten |
| `eleccions.json` | Resultats a nivell de municipi: cens, votants, nuls, blancs, vàlids, vots i regidors per candidatura |
| `seccions.json` | Resultats per secció censal (districte-secció) per a cada convocatòria |
| `fonts.json` | Conjunts de dades d'origen i data d'actualització |

## Fonts

Dades Obertes de Catalunya, Subdirecció General de Processos Electorals: «Processos electorals - Vots» (`ntc4-rnwr`) i «Processos electorals - Participació» (`irrv-2mfc`). S'exclou el Senat (llistes obertes).

**Validació (28/11/2026, Viladecans):** municipals 2015, 2019 i 2023 i generals 2015 coincideixen vot a vot amb els resultats oficials. A les generals 2023 hi ha diferències de menys de 50 vots per candidatura respecte de les xifres de l'Interior (escrutini definitiu amb vot exterior): s'ha d'indicar quina font es fa servir.

## Què no recull

Geometries de les seccions censals, resultats posteriors a l'última actualització del conjunt de dades (p. ex. la nit electoral), dades sociodemogràfiques, enquestes i documents interns.

## Geometries de les seccions censals

`scripts/geometries.py <slug>` (s'executa sol a l'Action després dels resultats) descarrega els límits de les seccions de l'INE (OGC API Features, una col·lecció per any) per a 2023, 2024 i 2026, en WGS84, a `municipis/<slug>/geometries/`. L'INFORME.md diu si cada capa quadra amb les seccions dels resultats. Si l'INE no té un any, prova l'ICGC (servei ATOM).
