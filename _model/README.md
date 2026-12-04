# Motor estadístic municipal · Think O'Clock (v2.0)

Model de projecció de les municipals de 2027, comú per a tots els simuladors del repositori. Substitueix el
motor exploratori v1.0 (β fixes per partit + ajustos manuals) per un model **estimat i validat fora de mostra**
amb 12 municipis × 10 municipals (1987–2023): Viladecans, Gavà, Sant Boi, Cornellà, Esplugues, Badalona, Granollers, Lleida, Manresa, Mollet, Reus i Roses. El Prat i Castelldefels se n’exclouen per decisió de l’equip (comportament no comparable).

## Execució

```bash
cd _model
pip install -r requirements.txt
python -m model.run      # panel, backtests, calibratge, participació, projeccions i escenaris → sortida/
python -m model.eda      # exploratori, autocorrelació espacial i gràfics → sortida/ i sortida/figures/
python -m pytest tests   # proves (D'Hondt amb el ple real de 2023, famílies, absència de data leakage)
```

Determinista: llavor `20270528` (Monte Carlo) i `1` (permutacions de Moran). Temps: menys d'un minut.

## Afegir un municipi

1. Demanar el dossier de dades (`_dades-electorals/peticions/<municipi>.txt` o l'Action «Dades electorals municipi»).
2. Afegir el resultat del 29N a `dades29n/<slug>.json` (format del panell de la nit electoral).
3. Opcional: `config/<slug>.json` amb l'oferta electoral 2027 i les unions de seccions redibuixades.
4. `python -m model.run && python -m model.eda`. El municipi entra automàticament al panel agrupat: **cada municipi
   nou millora l'estimació de tots els altres** (vegeu l'informe, fase 7).

## Estructura

| Fitxer | Contingut |
|---|---|
| `model/families.py` | Harmonització de candidatures en famílies (regles explícites; coalicions mixtes → dada absent) |
| `model/data.py` | Càrrega dels dossiers oficials i del 29N; calendari per evitar data leakage |
| `model/panel.py` | Panel municipi × municipal × família amb predictors anteriors a cada municipal |
| `model/sections.py` | Panel per secció censal harmonitzada (unió de seccions senceres, mai per superfície) |
| `model/models.py` | Bateria de models A–G i variants (S, S2, S3, F1, F2, R) |
| `model/evaluate.py` | Validació temporal (rolling origin), D'Hondt amb barrera del 5% sobre vàlids |
| `model/uncertainty.py` | Bootstrap per blocs dels errors fora de mostra, calibrat al 80% |
| `model/turnout.py` | Model de participació independent, amb backtest |
| `model/project.py` | Projecció 2027 (oferta electoral, senyal de bloc ERC+Comuns pel 29N) |
| `model/scenarios.py` | Escenaris condicionals (hipòtesis externes, separades del model) |
| `model/eda.py`, `model/spatial.py`, `model/figures.py` | Exploratori, I de Moran, gràfics |
| `ESPECIFICACIO_MOTOR.md` | Especificació per substituir el motor dels simuladors (TypeScript) |
| `DICCIONARI.md` | Diccionari de variables dels fitxers de sortida |
