# LLEIDA 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per al PSC de Lleida · Release 1 (30/11/2026)

Rèplica de MOLLET 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Lleida i centrada en el PSC (Fèlix Larrosa): regidors, primera posició, majoria absoluta i majories (14 de 27). Publicada a **thinkoclock.eu/lleida2027** (pàgina xifrada). Vegeu `docs/DECISIONS.md`.

## Ordres

```bash
cd _lleida2027
npm install
npm test                         # tests del motor
npm run build                    # comprova tipus i genera dist/index.html
PW='…' npm run publish:page      # xifra i escriu ../lleida2027/index.html
python3 scripts/import_dossier.py  # torna a importar el dossier de dades
```

El pont del 29N (`/dades29n/pont.js`, municipi `lleida`) ja és dins de `scripts/publish.mjs`.
