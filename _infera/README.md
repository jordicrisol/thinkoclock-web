# INFERA · Think O'Clock

Panell central d'intel·ligència electoral i informes interactius per municipi.

- `thinkoclock.eu/infera/` — panell central (contrasenya `PW_INFERA`): dades globals (cobertura, 29N, correlacions, error del motor, mobilització) i un gestor per municipi (fotografia del vot, hipòtesis, ple, correlacions per secció, backtest, participació).
- `thinkoclock.eu/infera/<municipi>/` — l'informe definitiu del client, interactiu (contrasenya del simulador del client, `PW_<MUNICIPI>`).

## Com funciona
- **Un sol motor** (`src/engine.js`): el model S2 de `_model` amb les hipòtesis com a dades. Serveix el panell i tots els informes.
- **Una fitxa per municipi** (`privat/<slug>/model.json`): oferta, ple, hipòtesis (tipus, valors, ordre, estat, control del laboratori) i passos de l'informe. Tipus: `beta`, `senyal_podem`, `trasvas`, `nivell`, `retirada`, `llista_local`, `mobilitzacio`, `participacio`.
- **Fitxa desada** (`infera/dades/<slug>.enc`, xifrada amb la contrasenya del panell): el panell la carrega i la desa des del laboratori («Desar hipòtesis»), amb historial a git. `scripts/sembra.mjs` la crea a partir de la fitxa de l'informe.
- **Fitxa publicada al client** (`infera/<slug>/escenari.enc`, xifrada amb la contrasenya del client): l'informe la carrega i ho recalcula tot amb el motor (ple, pas a pas, fotografia, textos amb xifres). Sense escenari publicat, l'informe fa servir la fitxa de l'informe definitiu.

## Dades
- Públiques (al repositori): `_model/sortida`, `_dades-electorals` (inclosos els microdades del CEO a `_dades-electorals/ceo/`), `dades29n`, simuladors.
- **Privades (fora del repositori, `privat/`, a `.gitignore`)**: hipòtesis validades de cada informe (`privat/informes/*.json`), textos de l'informe (`privat/<slug>/informe.json`) i el model de perfils (`privat/<slug>/perfils-29n.json`). Per això les pàgines es construeixen i xifren en local.

## Ordres
```bash
cd _infera && npm install
npm run dades                                   # data.json i dades de cada informe
DEV=1 node scripts/build.mjs                    # còpies sense xifrar a dist/ per revisar
PW_INFERA=... PW_VILADECANS=... node scripts/build.mjs   # xifra i escriu ../infera/
```
Afegir un informe: `privat/<slug>/informe.json` + un script `scripts/build_<slug>.py` que generi `src/informes/<slug>-dades.json`.
