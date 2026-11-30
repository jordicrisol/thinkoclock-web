# MOLLET 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per a ERC Mollet · Release 1 (30/11/2026)

Rèplica de REUS 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Mollet del Vallès i centrada en ERC (Sergi Suárez): regidors, posició, majoria absoluta del PSC i majories (13 de 25). Publicada a **thinkoclock.eu/mollet2027** (pàgina xifrada). Vegeu `docs/DECISIONS.md`.

## Ordres

```bash
cd _mollet2027
npm install
npm test                         # tests del motor
npm run build                    # comprova tipus i genera dist/index.html
PW='…' npm run publish:page      # xifra i escriu ../mollet2027/index.html
python3 scripts/import_dossier.py  # torna a importar el dossier de dades
```

El pont del 29N (`/dades29n/pont.js`, municipi `mollet`) ja és dins de `scripts/publish.mjs`.
