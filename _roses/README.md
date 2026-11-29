# ROSES 2027 · Electoral Intelligence

*A Think O'Clock product* · Producte privat per a ERC - SOM Roses · Release 1 (29/11/2026)

Rèplica de VILADECANS 2027 (mateix motor, interfície i sistema de publicació; base directa: MANRESA 2027) calibrada per a Roses i centrada en ERC-SOM (Joan Plana): regidors, primera força, alcaldia i majories (11 de 21).

Publicada a **thinkoclock.eu/roses2027** (pàgina xifrada amb contrasenya; vegeu `docs/DECISIONS.md` sobre els límits d'aquesta protecció).

## Estructura

```
_roses/                     Codi font (Jekyll no publica carpetes amb guió baix)
  src/data/                 Dades OFICIALS: eleccions, espais polítics, coalicions, seccions censals
  src/engine/               Motor electoral independent de la interfície
    dhondt.ts               Repartiment D'Hondt, barrera del 5%, desempat documentat
    model.ts                Model exploratori v1.0 (Roses) i paràmetres per defecte
    simulate.ts             Monte Carlo: regidors d'ERC, primera força, coalicions, alcaldia
    validate.ts             Validació d'entrades, lectura CSV, esquema JSON (Zod)
    engine.test.ts          Tests (Vitest) amb casos coneguts de Roses
  src/state/                Estat (dades INTRODUÏDES) i càlcul derivat (resultats GENERATS)
  src/ui/                   Sistema de disseny, gràfics i pàgines
  scripts/import_dossier.py Importa el dossier de _dades-electorals/municipis/roses
  scripts/publish.mjs       Construeix la pàgina xifrada a ../roses2027/
  private/                  Dades internes (no al repositori): prioritat de seccions
  docs/DECISIONS.md         Registre de decisions, hipòtesis, validació i pendents
roses2027/index.html      Pàgina publicada (xifrada)
```

## Ordres

```bash
cd _roses
npm install
python3 scripts/import_dossier.py  # regenera src/data des del dossier de l'agent
npm test                           # tests del motor
npm run dev                        # desenvolupament local
npm run build                      # comprova tipus i genera dist/index.html (un sol fitxer)
PW='…' npm run publish:page        # xifra i escriu ../roses2027/index.html
```

Després de `publish:page`, cal fer commit i push de `roses2027/index.html`. GitHub Pages el publica en un o dos minuts. La contrasenya no es desa al repositori.

## Guia d'actualització

**Nit electoral del 29N (sense tocar codi):** a *Election Night*, introduir els vots de Roses o importar un fitxer.
- CSV: `candidatura;vots`, amb files opcionals `cens`, `blanc`, `nuls`. L'espai s'assigna pel nom; cal revisar-lo.
- JSON: `{ "status": "provisional", "scrutinized": 87.5, "census": 11600, "blank": 60, "null": 70, "candidates": [{ "name": "ERC + Podem", "family": "ERC", "votes": 760 }] }`
- Les dades introduïdes es guarden al navegador de cada usuari; no es comparteixen entre dispositius.

**Canviar el model:** valors per defecte a `DEFAULT_PARAMS` (`src/engine/model.ts`). Qualsevol canvi s'anota a `docs/DECISIONS.md` i puja `MODEL_VERSION`.

**Coalicions:** `COALITIONS` a `src/data/families.ts`.

**Seccions censals:** la prioritat interna va a `private/sections-priority.json` (fora del repositori) i només entra a la pàgina xifrada si existeix en construir.
