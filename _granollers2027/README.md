# GRANOLLERS 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per al PSC Granollers · Release 1 (28/11/2026)

Plataforma d'intel·ligència electoral municipal. Tradueix resultats de les generals a escenaris per al ple de 25 regidors de Granollers, amb forquilles, comparació amb el 2023 i documentació del model.

Publicada a **thinkoclock.eu/granollers2027** (pàgina xifrada amb contrasenya; vegeu `docs/DECISIONS.md` sobre els límits d'aquesta protecció).

## Estructura

```
_granollers2027/            Codi font (Jekyll no publica carpetes amb guió baix)
  src/data/                 Dades OFICIALS: eleccions, espais polítics, seccions censals
  src/engine/               Motor electoral independent de la interfície
    dhondt.ts               Repartiment D'Hondt, barrera del 5%, desempat documentat
    model.ts                Model exploratori v1.0 i paràmetres per defecte
    simulate.ts             Monte Carlo amb llavor configurable
    validate.ts             Validació d'entrades, lectura CSV, esquema JSON (Zod)
    engine.test.ts          Tests (Vitest) amb casos coneguts
  src/state/                Estat (dades INTRODUÏDES) i càlcul derivat (resultats GENERATS)
  src/ui/                   Sistema de disseny, gràfics i pàgines
  scripts/publish.mjs       Construeix la pàgina xifrada a ../granollers2027/
  private/                  Dades internes (no al repositori): prioritat de seccions
  docs/DECISIONS.md         Registre de decisions, hipòtesis, limitacions i pendents
granollers2027/index.html   Pàgina publicada (xifrada)
```

Separació de dades: **oficials** a `src/data`, **introduïdes** a l'estat del navegador (`src/state/store.ts`), **generades pel model** a `src/state/compute.ts`. Cap càlcul electoral dins dels components visuals.

## Ordres

```bash
cd _granollers2027
npm install
npm test                         # tests del motor
npm run dev                      # desenvolupament local
npm run build                    # comprova tipus i genera dist/index.html (un sol fitxer)
PW='…' npm run publish:page      # xifra i escriu ../granollers2027/index.html
```

Després de `publish:page`, cal fer commit i push de `granollers2027/index.html`. GitHub Pages el publica en un o dos minuts.

## Guia d'actualització de dades

**Nit electoral (sense tocar codi):** a *Election Night*, introduir els vots o importar un fitxer.
- CSV: `candidatura;vots`, amb files opcionals `cens`, `blanc`, `nuls`. L'espai municipal s'assigna pel nom; cal revisar-lo.
- JSON: `{ "status": "provisional", "scrutinized": 87.5, "census": 49800, "blank": 330, "null": 260, "candidates": [{ "name": "PSC", "family": "PSC", "votes": 13100 }] }`
- Cada importació i cada «Desar versió» queda al registre d'actualitzacions, d'on es pot recuperar.
- Les dades introduïdes es guarden al navegador de cada usuari; no es comparteixen entre dispositius.

**Dades oficials:** `python3 scripts/import_dossier.py` regenera `src/data/` des de `_dades-electorals/municipis/granollers` (dossier de l'agent de dades). Totes les convocatòries surten de la Generalitat, també les generals 2023.

**Afegir una elecció oficial:** nou objecte a `src/data/elections.ts` amb `status`, `source` i notes. Si és parcial, `status: 'partial'`. Executar `npm test`.

**Canviar el model:** els valors per defecte són a `DEFAULT_PARAMS` (`src/engine/model.ts`). Qualsevol canvi s'ha d'anotar a `docs/DECISIONS.md` i pujar `MODEL_VERSION`.

**Seccions censals:** 35 seccions (les mateixes de 2015 a 2024), geometries INE de gener de 2024. Si l'equip defineix una prioritat per secció, va a `private/sections-priority.json` (fora del repositori, format `{"01-001": {"priority": 1}}`) i només entra a la pàgina xifrada si existeix en construir.

## Fitxers de demostració

El botó «Carregar demostració (fictícia)» carrega un escenari inventat, marcat sempre com a **Escenari de demostració (fictici)** a la barra d'estat.
