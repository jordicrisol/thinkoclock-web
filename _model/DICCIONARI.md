# Diccionari de variables · sortida/

Tots els percentatges són **sobre vots vàlids (candidatures + blanc)**, la base de la barrera del 5% (LOREG art. 180).

## panel_municipal.csv — una fila per municipi × municipal objectiu × família

| Variable | Definició |
|---|---|
| `mun`, `mid`, `year`, `fam` | Municipi (slug), id de la municipal (`M20231`…, `M20271` = objectiu sense resultat), any, família |
| `y` | % municipal observat (NaN a 2027 i quan una coalició mixta impedeix comparar) |
| `m_prev` | % a la municipal anterior |
| `g`, `g_id` | % a la darrera general **anterior** a la municipal objectiu |
| `gn`, `gn_id` | % a la general més propera (abans o després) a la municipal anterior, sempre anterior a l'objectiu |
| `gp` | % a la darrera general anterior a la municipal anterior |
| `gi` | General interpolada linealment a la data de la municipal anterior |
| `a`, `an`, `ap` | El mateix amb les autonòmiques (`a` darrera, `an` més propera a la municipal anterior) |
| `eu` | Darreres europees estrictament anteriors (les del mateix dia de la municipal s'exclouen) |
| `dy` | `y − m_prev` |
| `dg`, `dgn`, `dgi`, `dan` | `g − gp`, `g − gn`, `g − gi`, `a − an`: senyals de canvi supramunicipal |
| `turn`, `turn_prev`, `turn_g`, `turn_gp`, `turn_a` | Participació (% votants sobre cens) |
| `cens`, `cens_prev`, `valids` | Cens i vots vàlids |
| `seats`, `n_seats` | Regidors obtinguts per la família i regidors del ple |
| `ran`, `ran_prev` | La família es presenta a la municipal objectiu / a l'anterior |
| `inc` | La família tenia la llista més votada en regidors a la municipal anterior (alcaldia, aproximació) |
| `blank_prev`, `oth_prev` | % blanc i % altres llistes a la municipal anterior |

## backtest_detall.csv — predicció fora de mostra de cada model

`model`, `year`, `mun`, `fam`, `y` (real), `yhat` (estimat, normalitzat), `err = yhat − y`, `seats`, `seats_hat`,
`serr`, `n_seats`, `entry` (primera vegada que es presenta), `valids`, `blank`.

## panel_seccions.csv — per unitat territorial harmonitzada

`unit` = codis de secció units amb `+` quan els límits han canviat (vegeu `model/sections.py`). Variables com al panel
municipal (`y`, `m_prev`, `g`, `gn`, `dy`, `dgn`, `valid`, `turn`, `cens`).

## projeccio2027_<slug>.json — sortida per al simulador

Vegeu `ESPECIFICACIO_MOTOR.md` (contracte de dades).

## Altres

`matriu_models.csv` (matriu comparativa), `error_per_any.csv`, `calibratge_incertesa.csv`, `participacio_backtest.csv`,
`escenaris_condicionals_<slug>.csv`, `eda_*.csv` (correlacions, β per any i per municipi, I de Moran), `figures/*.png`.

## Transformacions

1. Candidatures → famílies amb `model/families.py` (regles explícites). Coalicions que barregen famílies
   (Badalona 2019 GBeC+ERC, JxSí 2015, PSC-CC-IC-V 1999) → les famílies afectades queden com a dada absent.
2. 29N: ERC i Podem en una sola llista. El senyal per a ERC i Comuns es calcula com a bloc (no es reparteix Podem).
3. Seccions: unió de seccions senceres quan el codi desapareix o el cens canvia >12% entre convocatòries consecutives,
   dins del mateix districte, més unions manuals documentades a `config/<slug>.json`.
