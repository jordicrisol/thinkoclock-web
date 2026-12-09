// Motor de GRANOLLERS 2027 (client PSC Granollers): motor S2 de _model amb les hipòtesis validades el 7/12/2026.
import { makeEngine, shift } from '../motor-s2.js';
import BASES from '../informes/bases.json';
const B0 = BASES.granollers;
const B = { ...B0, nullRate: 0.013, fams: B0.fams.map((x) => ({ ...x, ran: ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX', 'CUP', 'AC'].includes(x.fam) })) };
export const partit = 'PSC', majoria = 13, total = 25, slug = 'granollers';
const PRI23 = 6.75; // Primàries Granollers 2023 (% vàlids): llista local que pot treure regidors
const FAMS = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX', 'CUP', 'AC'];
B.mobilise = (m, H, dt) => { if (dt && H.eP) shift(m, 'PSC', H.eP * dt, FAMS.filter((f) => f !== 'PSC' && m[f] > 0), 0.9); };
function hyp(m, p) {
  const H = p.hypotheses;
  m.PRI = m.LOC * PRI23 / B.loc; m.LOC -= m.PRI;
  if (H.eP) B.mobilise(m, H, B.turnoutModel - H.turnout);
  if (H.priToAc) { const mv = m.PRI * H.priToAc; m.PRI -= mv; m.AC = (m.AC ?? 0) + mv; }
  if (H.acLevel) { const need = H.acLevel - (m.AC ?? 0); if (need > 0) { const pp = Math.min(1, need * 0.2); shift(m, 'AC', pp, ['PSC'], 0.9); shift(m, 'AC', need - pp, ['JUN', 'PP', 'VOX'], 0.9); } }
  if (H.voxFromPsc) shift(m, 'VOX', H.voxFromPsc, ['PSC'], 0.9);
  if (H.mayor) shift(m, 'PSC', H.mayor, ['ERC', 'JUN'], 0.5);
}
const E = makeEngine(B, hyp, { client: partit, majoria, total });
const base = () => { const p = E.defaults(); p.beta.CUP = 0; return p; };
export function validated() { const p = base(); Object.assign(p.hypotheses, { turnout: 51, turnoutBand: 2, eP: 0.384, priToAc: 0.5, acLevel: 10, voxFromPsc: 1, mayor: 0, localLists: B.loc }); return p; }
export function modelOnly() { const p = base(); Object.assign(p.hypotheses, { turnout: B.turnoutModel, turnoutBand: 0, eP: 0, priToAc: 0, acLevel: 0, voxFromPsc: 0, mayor: 0, localLists: B.loc }); return p; }
export const controls = [
  ['hypotheses.turnout', 'Participació central (% cens)', 45, 62, 0.5, '%', 'P'],
  ['hypotheses.eP', 'Mobilització diferencial (punts PSC per punt)', 0, 0.8, 0.02, '', 'M'],
  ['hypotheses.priToAc', 'H1 · Part del vot de Primàries que va a Aliança', 0, 1, 0.05, '', 'H1'],
  ['hypotheses.acLevel', 'H2 · Aliança Catalana (% vàlids)', 0, 16, 0.5, '%', 'H2'],
  ['hypotheses.voxFromPsc', 'H3 · Vox, punts presos del PSC', 0, 3, 0.5, 'p.', 'H3'],
  ['hypotheses.mayor', "H4 · Efecte Barnusell (punts d'ERC i Junts)", 0, 4, 0.5, 'p.', 'H4'],
];
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
export function scenario(params, { n = 2000 } = {}) {
  const P = partit, H = params.hypotheses, pr = E.project(params);
  const sim = E.simulate(params, { n });
  const vv = (pts, x = pr) => Math.max(0, Math.round((pts / 100) * x.municipalValid));
  const gapAt = (t) => { const z = structuredClone(params); z.hypotheses.turnout = t; const x = E.project(z); const g = E.gap(x.shares, x.blank, majoria); return g == null ? null : vv(g, x); };
  const g = E.gap(pr.shares, pr.blank, majoria);
  const st = [{ label: 'Municipals 2023', txt: 'Punt de partida: 13 regidors.', pct: 41.0, seats: 13 }]; const cur = modelOnly();
  const add = (label, txt, fn) => { fn && fn(cur); const x = E.project(cur); st.push({ label, txt, pct: +x.shares[P].toFixed(1), seats: x.seats[P] ?? 0 }); };
  add('Com ha anat el 29N', "Generals: del 38,7% al 31,9%. N'arriben 7 de cada 10 punts.");
  add(`Participació baixa (${f1(H.turnout - H.turnoutBand)}–${f1(H.turnout + H.turnoutBand)}%)`, 'Si vota menys gent, el nostre vot pesa més.', (c) => { c.hypotheses.turnout = H.turnout; c.hypotheses.eP = H.eP; });
  if (H.priToAc) add("Primàries s'afebleix", `El ${Math.round(H.priToAc * 100)}% del seu vot va a Aliança.`, (c) => (c.hypotheses.priToAc = H.priToAc));
  if (H.acLevel) add(`Aliança al ${f1(H.acLevel)}%`, 'Pren vot de Junts, del PP, de Vox i una mica del PSC.', (c) => (c.hypotheses.acLevel = H.acLevel));
  if (H.voxFromPsc) add(`Vox, ${f1(H.voxFromPsc)} punt${H.voxFromPsc === 1 ? '' : 's'} més`, 'Pres del vot del PSC als barris treballadors.', (c) => (c.hypotheses.voxFromPsc = H.voxFromPsc));
  if (H.mayor) add('Efecte alcaldessa', `+${f1(H.mayor)} punts, presos d'ERC i Junts.`, (c) => (c.hypotheses.mayor = H.mayor));
  st.forEach((s, i) => (s.d = i ? +(s.pct - st[i - 1].pct).toFixed(1) : null));
  const fk = sim.forks[P];
  return {
    pct: +pr.shares[P].toFixed(1), vots: Math.round(vv(pr.shares[P]) / 100) * 100, ple: Object.fromEntries(Object.entries(pr.seats).filter(([, v]) => v > 0)),
    forquilla: `${fk.seats[0]}–${fk.seats[1]}`, probMajoria: Math.round(sim.majority[P] ?? 0),
    falten: g == null ? null : { central: vv(g), baixa: gapAt(H.turnout - H.turnoutBand), alta: gapAt(H.turnout + H.turnoutBand) },
    turnout: [H.turnout - H.turnoutBand, H.turnout + H.turnoutBand], pas: st, hist: sim.hist, n,
    shares: Object.fromEntries(Object.entries(pr.shares).map(([k, v]) => [k, +v.toFixed(2)])), interval: fk.share.map((x) => +x.toFixed(1)),
    text: { pas: st.map((s) => s.txt), afegeix: `participació del ${f1(H.turnout - H.turnoutBand)}–${f1(H.turnout + H.turnoutBand)}% · Primàries afeblida (${Math.round(H.priToAc * 100)}% a Aliança) · Aliança al ${f1(H.acLevel)}% · Vox, ${f1(H.voxFromPsc)} punt${H.voxFromPsc === 1 ? '' : 's'} més del vot del PSC · ${H.mayor ? `efecte alcaldessa +${f1(H.mayor)}` : 'cap efecte alcaldessa afegit'}` },
  };
}
