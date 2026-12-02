# VILADECANS 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per al PSC Viladecans · Release 1 (28/11/2026)

Plataforma d'intel·ligència electoral municipal. Tradueix resultats de les generals a escenaris per al ple de 25 regidors de Viladecans, amb forquilles, comparació amb el 2023 i documentació del model.

Publicada a **thinkoclock.eu/viladecans2027** (pàgina xifrada amb contrasenya; vegeu `docs/DECISIONS.md` sobre els límits d'aquesta protecció).

## Estructura

```
_viladecans2027/            Codi font (Jekyll no publica carpetes amb guió baix)
  src/data/                 Dades OFICIALS: eleccions, espais polítics, seccions censals
  src/engine/               Motor electoral independent de la interfície
    dhondt.ts               Repartiment D'Hondt, barrera del 5%, desempat documentat
    model.ts                Model exploratori v1.0 i paràmetres per defecte
    simulate.ts             Monte Carlo amb llavor configurable
    validate.ts             Validació d'entrades, lectura CSV, esquema JSON (Zod)
    engine.test.ts          Tests (Vitest) amb casos coneguts
  src/state/                Estat (dades INTRODUÏDES) i càlcul derivat (resultats GENERATS)
  src/ui/                   Sistema de disseny, gràfics i pàgines
  scripts/publish.mjs       Construeix la pàgina xifrada a ../viladecans2027/
  private/                  Dades internes (no al repositori): prioritat de seccions
  docs/DECISIONS.md         Registre de decisions, hipòtesis, limitacions i pendents
viladecans2027/index.html   Pàgina publicada (xifrada)
```

Separació de dades: **oficials** a `src/data`, **introduïdes** a l'estat del navegador (`src/state/store.ts`), **generades pel model** a `src/state/compute.ts`. Cap càlcul electoral dins dels components visuals.

## Ordres

```bash
cd _viladecans2027
npm install
npm test                         # tests del motor
npm run dev                      # desenvolupament local
npm run build                    # comprova tipus i genera dist/index.html (un sol fitxer)
PW='…' npm run publish:page      # xifra i escriu ../viladecans2027/index.html
```

Després de `publish:page`, cal fer commit i push de `viladecans2027/index.html`. GitHub Pages el publica en un o dos minuts.

## Guia d'actualització de dades

**Nit electoral (sense tocar codi):** a *Election Night*, introduir els vots o importar un fitxer.
- CSV: `candidatura;vots`, amb files opcionals `cens`, `blanc`, `nuls`. L'espai municipal s'assigna pel nom; cal revisar-lo.
- JSON: `{ "status": "provisional", "scrutinized": 87.5, "census": 49800, "blank": 330, "null": 260, "candidates": [{ "name": "PSC", "family": "PSC", "votes": 13100 }] }`
- Cada importació i cada «Desar versió» queda al registre d'actualitzacions, d'on es pot recuperar.
- Les dades introduïdes es guarden al navegador de cada usuari; no es comparteixen entre dispositius.

**Afegir una elecció oficial:** nou objecte a `src/data/elections.ts` amb `status`, `source` i notes. Si és parcial, `status: 'partial'`. Executar `npm test`.

**Canviar el model:** els valors per defecte són a `DEFAULT_PARAMS` (`src/engine/model.ts`). Qualsevol canvi s'ha d'anotar a `docs/DECISIONS.md` i pujar `MODEL_VERSION`.

**Vot per perfils (espai Profiles):** llegeix `private/perfils-29n.json` (fora del repositori), generat pel model de perfils del projecte de Claude. Sense aquest fitxer, l'espai mostra un avís. Cal compilar i xifrar en local.

**Seccions censals:** `src/data/sections-parlament2024.json` es genera des del full «mapa inteligencia electoral.xlsx» del projecte. La columna de prioritat va a `private/sections-priority.json` (fora del repositori) i només entra a la pàgina xifrada si existeix en construir.

## Fitxers de demostració

El botó «Carregar demostració (fictícia)» carrega un escenari inventat, marcat sempre com a **Escenari de demostració (fictici)** a la barra d'estat.
