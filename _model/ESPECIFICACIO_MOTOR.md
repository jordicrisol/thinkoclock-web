# Especificació del motor estadístic v2.0 per als simuladors

Destinatari: agent de desenvolupament dels simuladors (`_<municipi>2027`, React + TypeScript).
Abast: **substituir el motor** (`src/engine/model.ts` i `simulate.ts`). La interfície no es redissenya en aquesta fase.

## 1. Principi

El motor v1.0 aplica coeficients fixos (β) escrits a mà, diferents a cada municipi, i ajustos manuals. El v2.0 fa
servir **un sol model estimat amb dades** (S2: swing parcial de generals i autonòmiques), comú a tots els municipis,
amb paràmetres i incertesa que surten de `_model/` (Python). El simulador **no estima res**: llegeix fitxers.

## 2. Fitxers d'entrada (generats per `python -m model.run`)

| Fitxer | Ús al simulador |
|---|---|
| `_model/sortida/projeccio2027_<slug>.json` | Estimació central, intervals, distribució de regidors, participació (pàgina Overview i Method) |
| `_model/sortida/motor_parametres.json` | Coeficients, ràtios d'entrada, blocs d'errors, escala i κ de participació (Scenario Lab i nit electoral) |
| `_model/sortida/escenaris_condicionals_<slug>.csv` | Escenaris amb hipòtesis externes, etiquetats com a tals |

Proposta: un `scripts/import_motor.py` per simulador que copiï els dos JSON a `src/data/` (com fa `import_dossier.py`).

## 3. Algorisme (per reproduir en TypeScript)

Entrades per família f que es presenta el 2027 (`oferta2027` del JSON; editable a l'Scenario Lab):
`m_prev` (% municipal 2023), `g` (% general recent), `gn` (% general més propera a la municipal anterior),
`a`, `an` (el mateix amb autonòmiques). Totes sobre vàlids. El fitxer `projeccio2027_<slug>.json → entrades` les dona.

```
1. Senyal: dgn_f = g_f − gn_f ;  dan_f = a_f − an_f
   29N: ERC i Comuns en bloc → R = (g_ERC + g_COM) / (gn_ERC + gn_COM); g_ERC = gn_ERC·R; g_COM = gn_COM·R
2. Família que repeteix:  ŷ_f = max(0, m_prev_f + β_g[f]·dgn_f + β_a[f]·dan_f)
   (β de `coeficients`; si una família no hi és, `coeficients_comuns`)
   Família nova (no es va presentar el 2023): ŷ_f = ratio_entrada[f] · g_f  (o `ratio_entrada_comuna`)
3. Altres llistes (locals): els % de cada llista no adscrita de la municipal anterior (persistència).
   Blanc: % de la municipal anterior (fix).
4. Normalització: k = (100 − blanc) / (Σ ŷ_f + Σ altres) ; tots els % × k.
5. Regidors: D'Hondt amb el nombre de regidors del ple, barrera del 5% sobre vàlids (candidatures + blanc),
   desempat per més vots (LOREG 163.1.c). Es manté `dhondt.ts` actual: ja és correcte.
```

Participació central: `p = participació_municipal_2023 + κ·(participació_general_recent − participació_general_propera)`.
Afecta només els vots absoluts (vàlids = cens × p × (1 − taxa de nuls 2023)), no els percentatges.

## 4. Simulació (substitueix la Monte Carlo de σ_PSC = 3,5)

Per a cada una de N = 5.000 simulacions (llavor `motor_parametres.llavor`, generador `mulberry32` actual):

```
b = blocs_errors[ randInt(len) ]                      // un municipi-elecció del passat, sencer
per a cada família f:
    z = b[f] si existeix; si no, un valor a l'atzar de errors_per_familia[f]
        (si aquesta llista té < 15 valors, de errors_per_familia['_'])
    v_f = max(0,05, ŷ_f + escala_errors · z · √(ŷ_f·(100 − ŷ_f)))
per a cada altra llista: z de errors_per_familia['_'], mateixa fórmula (mínim 0)
normalitzar (pas 4) i aplicar D'Hondt (pas 5)
```

Indicadors: percentils 10 i 90 (interval del 80%), mediana, % de simulacions amb majoria absoluta, % amb primera força.
Terminologia: «% d'escenaris simulats amb majoria absoluta», mai «probabilitat de guanyar».
L'escala està calibrada perquè els intervals del 80% van cobrir el 80% dels resultats reals a la validació (1995–2023).

## 5. Hipòtesis externes (Scenario Lab)

Es mantenen com a **controls separats, desactivats per defecte**, aplicats després del pas 4:
- Efecte candidatura (punts per a una família, presos d'altres): equival a l'antic «efecte Olga».
- Pendent propi del municipi per a una família (substitueix β_g[f]).
- Oferta electoral (qui es presenta) i llistes locals.
La pantalla ha de mostrar sempre el resultat del model sense hipòtesis al costat del resultat amb hipòtesis.

## 6. Proves d'acceptació

1. Amb els paràmetres per defecte, el motor TS ha de reproduir `projeccio2027_<slug>.json → candidatures[*].pct`
   amb un error < 0,01 punts i els mateixos regidors centrals.
2. Amb la mateixa llavor, els percentils de regidors han de coincidir amb el JSON (±1 regidor per l'atzar del generador).
3. Es mantenen els tests actuals de `dhondt.ts` (plens 2015 i 2023).
4. Model neutre (β = 0, sense hipòtesis) = municipals 2023 renormalitzades sense les llistes que no es presenten.

## 7. Què NO ha de fer el motor

- No aplicar cap ajust manual per defecte.
- No fer servir una general posterior a la municipal objectiu en cap càlcul (data leakage).
- No mostrar una forquilla de regidors més estreta que la del JSON.
