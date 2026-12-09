// Motor del simulador VILADECANS 2027 (v2.1) reutilitzat tal qual, amb el resultat del 29N.
import { project, gapToMajority, teamPreset, DEFAULT_PARAMS } from '../../../_viladecans2027/src/engine/model.ts';
import { simulate } from '../../../_viladecans2027/src/engine/simulate.ts';
import R29N from '../../../_viladecans2027/src/data/resultat29n.json';
export const input = { census: R29N.census, blank: R29N.blank, null: R29N.null, candidates: R29N.candidates.map((c, i) => ({ id: 'c' + i, name: c.name, family: c.family, votes: c.votes })) };
export { project, gapToMajority, simulate };
export const partit = 'PSC', majoria = 13, total = 25;
export const validated = () => teamPreset();
export const modelOnly = () => structuredClone(DEFAULT_PARAMS);
// Controls editables: [clau, etiqueta, mín, màx, pas, unitat, id d'hipòtesi]
export const controls = [
  ['families.PSC.beta', 'H1 · β del PSC (trasvàs generals → municipals)', 0, 1, 0.01, '', 'H1'],
  ['hypotheses.ercWear', "H2 · Fi del desgast: punts d'ERC al PSC", 0, 4, 0.5, 'p.', 'H2'],
  ['hypotheses.acLevel', 'H3 · Aliança Catalana (% vàlids)', 0, 12, 0.5, '%', 'H3'],
  ['hypotheses.olgaEffect', "H4 · Efecte alcaldessa (punts d'ERC, Junts i Comuns)", 0, 6, 0.5, 'p.', 'H4'],
  ['hypotheses.comWithdrawal', 'H5 · Retirada de la cap de llista dels Comuns (punts)', 0, 3, 0.5, 'p.', 'H5'],
  ['hypotheses.ppGain', "H6 · El PP consolida l'avenç del 29N (punts)", 0, 4, 0.5, 'p.', 'H6'],
  ['hypotheses.turnout', 'Participació central (% cens)', 45, 62, 0.5, '%', 'P'],
  ['hypotheses.turnoutEffect', 'Mobilització diferencial (punts PSC per punt)', 0, 0.8, 0.02, '', 'M'],
];
// Pas a pas de l'informe: hipòtesis que s'activen a cada esglaó (acumulatiu)
export const steps = [
  ['Municipals 2023', null],
  ['Com ha anat el 29N', ['families.PSC.beta']],
  ["L'alcaldessa i la fi del desgast", ['hypotheses.olgaEffect', 'hypotheses.ercWear']],
  ["Els Comuns sense l'Encarna", ['hypotheses.comWithdrawal']],
  ['La dreta creix', ['hypotheses.ppGain', 'hypotheses.acLevel']],
  ['Participació baixa', ['hypotheses.turnoutEffect']],
];
const f1 = (x) => String(x).replace('.', ',');
// Textos de l'informe que depenen dels valors de les hipòtesis
export function describe(p) {
  const H = p.hypotheses, s = (x) => (x > 0 ? '+' : '') + f1(x);
  return {
    pas: ['Punt de partida.', `Generals: del 43,2% al 33,8%. N'arriben ${f1(Math.round(p.families.PSC.beta * 10))} de cada 10 punts.`,
      `Efecte alcaldessa (${s(H.olgaEffect)}) i ${f1(H.ercWear)} punt${H.ercWear === 1 ? '' : 's'} d'ERC que era desgast.`,
      `Perden ${f1(H.comWithdrawal)} punt${H.comWithdrawal === 1 ? '' : 's'}: la meitat torna al PSC.`,
      `El PP reté part de l'avenç del 29N (${s(H.ppGain)}); Aliança al ${f1(H.acLevel)}%.`,
      `${f1(H.turnout - H.turnoutBand)}–${f1(H.turnout + H.turnoutBand)}%: si vota menys gent, el nostre vot pesa més.`],
    afegeix: `efecte alcaldessa (${s(H.olgaEffect)}) · fi del desgast d'ERC (${s(H.ercWear)}) · Comuns sense l'Encarna (−${f1(H.comWithdrawal)}) · Aliança al ${f1(H.acLevel)}% · el PP reté part de l'avenç del 29N (${s(H.ppGain)}) · participació del ${f1(H.turnout - H.turnoutBand)}–${f1(H.turnout + H.turnoutBand)}%`,
  };
}
