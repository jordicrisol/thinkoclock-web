# INFERA · Think O'Clock

Panell central d'intel·ligència electoral i informes interactius per municipi.

- `thinkoclock.eu/infera/` — panell central (contrasenya `PW_INFERA`): dades globals (cobertura, 29N, correlacions, error del motor, mobilització) i un gestor per municipi (fotografia del vot, hipòtesis, ple, correlacions per secció, backtest, participació).
- `thinkoclock.eu/infera/<municipi>/` — l'informe definitiu del client, interactiu (contrasenya del simulador del client, `PW_<MUNICIPI>`).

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
