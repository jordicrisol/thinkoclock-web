# MANRESA 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per a ERC Manresa · Release 1 (28/11/2026)

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació) calibrada per a Manresa i centrada en ERC: regidors d'ERC, primera força, alcaldia i majories de govern (13 de 25).

Publicada a **thinkoclock.eu/manresa2027** (pàgina xifrada amb contrasenya; vegeu `docs/DECISIONS.md` sobre els límits d'aquesta protecció).

## Estructura

```
_manresa/                   Codi font (Jekyll no publica carpetes amb guió baix)
  src/data/                 Dades OFICIALS: eleccions, espais polítics, coalicions, seccions censals
  src/engine/               Motor electoral independent de la interfície
    dhondt.ts               Repartiment D'Hondt, barrera del 5%, desempat documentat
    model.ts                Model exploratori v1.0 (Manresa) i paràmetres per defecte
    simulate.ts             Monte Carlo: regidors d'ERC, primera força, coalicions, alcaldia
    validate.ts             Validació d'entrades, lectura CSV, esquema JSON (Zod)
    engine.test.ts          Tests (Vitest) amb casos coneguts de Manresa
  src/state/                Estat (dades INTRODUÏDES) i càlcul derivat (resultats GENERATS)
  src/ui/                   Sistema de disseny, gràfics i pàgines
  scripts/import_dossier.py Importa el dossier de _dades-electorals/municipis/manresa
  scripts/publish.mjs       Construeix la pàgina xifrada a ../manresa2027/
  private/                  Dades internes (no al repositori): prioritat de seccions
  docs/DECISIONS.md         Registre de decisions, hipòtesis, validació i pendents
manresa2027/index.html      Pàgina publicada (xifrada)
```

## Ordres

```bash
cd _manresa
npm install
python3 scripts/import_dossier.py  # regenera src/data des del dossier de l'agent
npm test                           # tests del motor
npm run dev                        # desenvolupament local
npm run build                      # comprova tipus i genera dist/index.html (un sol fitxer)
PW='…' npm run publish:page        # xifra i escriu ../manresa2027/index.html
```

Després de `publish:page`, cal fer commit i push de `manresa2027/index.html`. GitHub Pages el publica en un o dos minuts. La contrasenya no es desa al repositori.

## Guia d'actualització

**Nit electoral del 29N (sense tocar codi):** a *Election Night*, introduir els vots de Manresa o importar un fitxer.
- CSV: `candidatura;vots`, amb files opcionals `cens`, `blanc`, `nuls`. L'espai s'assigna pel nom; cal revisar-lo.
- JSON: `{ "status": "provisional", "scrutinized": 87.5, "census": 52500, "blank": 280, "null": 260, "candidates": [{ "name": "ERC + Podem", "family": "ERC", "votes": 5300 }] }`
- Les dades introduïdes es guarden al navegador de cada usuari; no es comparteixen entre dispositius.

**Canviar el model:** valors per defecte a `DEFAULT_PARAMS` (`src/engine/model.ts`). Qualsevol canvi s'anota a `docs/DECISIONS.md` i puja `MODEL_VERSION`.

**Coalicions:** `COALITIONS` a `src/data/families.ts`.

**Seccions censals:** la prioritat interna va a `private/sections-priority.json` (fora del repositori) i només entra a la pàgina xifrada si existeix en construir.
