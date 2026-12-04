"""Importa el motor estadístic v2.0 (_model/sortida) al simulador.

Genera src/data/motor.json amb:
  - coeficients S2 per família, ràtio d'entrada, escala i blocs d'errors fora de mostra (simulació)
  - participació (κ i estimació central)
  - projecció central de referència (prova d'acceptació: el motor TS l'ha de reproduir)
  - hipòtesis de context de l'equip (config/viladecans.json), per al preset del Scenario Lab
Executar després de `cd _model && python -m model.run`."""
import json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
M = os.path.join(ROOT, '..', '..', '_model')
p = json.load(open(os.path.join(M, 'sortida', 'motor_parametres.json')))
proj = json.load(open(os.path.join(M, 'sortida', 'projeccio2027_viladecans.json')))
cfg = json.load(open(os.path.join(M, 'config', 'viladecans.json')))
out = dict(
    versio=p['versio'], model=p['model'], entrenament=p['entrenament'], llavor=p['llavor'],
    coeficients=p['coeficients'], coeficients_comuns=p['coeficients_comuns'],
    ratio_entrada=p['ratio_entrada'], ratio_entrada_comuna=p['ratio_entrada_comuna'],
    escala_errors=p['escala_errors'], blocs_errors=p['blocs_errors'], errors_per_familia=p['errors_per_familia'],
    participacio=dict(kappa=p['participacio']['kappa'], central=proj['participacio']['central'],
                      p10=proj['participacio']['p10'], p90=proj['participacio']['p90']),
    oferta2027=cfg['oferta2027'], hipotesis_context=cfg.get('hipotesis_context', []),
    referencia={f: dict(pct=c['pct'], regidors=c['regidors'], p10=c['regidors_p10'], p90=c['regidors_p90'],
                        majoria=c['prob_majoria']) for f, c in proj['candidatures'].items()},
)
json.dump(out, open(os.path.join(ROOT, '..', 'src', 'data', 'motor.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('motor.json', len(json.dumps(out)), 'bytes')
