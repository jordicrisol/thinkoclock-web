// Motor de MOLLET 2027 (client ERC Mollet): motor S2 de _model amb les hipòtesis validades el 9/12/2026.
import { makeEngine, shift } from '../motor-s2.js';
import BASES from '../informes/bases.json';
const B = { ...BASES['mollet-del-valles'], census: 38860 };
export const partit = 'ERC', majoria = 13, total = 25, slug = 'mollet';
const AC_W = { JUN: 0.35, ERC: 0.2, VOX: 0.15, PP: 0.1, CUP: 0.1, COM: 0.05, PSC: 0.05 };
// Mobilització diferencial: per cada punt de participació per sota del model, ERC −eE i PSC +eP (la resta, proporcional)
B.mobilise = (m, H, dt) => { if (!dt) return; const others = (x) => Object.keys(m).filter((f) => !x.includes(f));
  shift(m, 'PSC', H.eP * dt, others(['PSC', 'ERC']), 0.9); shift(m, 'ERC', -H.eE * dt, others(['PSC', 'ERC']), 0.9); };
function hyp(m, p) {
  const H = p.hypotheses;
  if (H.acLevel > 0) { const lvl = H.acLevel; m.AC = 0; for (const [f, w] of Object.entries(AC_W)) if (m[f]) { const t = Math.min(w * lvl, 0.9 * m[f]); m[f] -= t; m.AC += t; } }
  if (H.candidateEffect) shift(m, 'ERC', H.candidateEffect, ['COM', 'PSC'], 0.5);
  if (H.eE || H.eP) B.mobilise(m, H, B.turnoutModel - H.turnout);
}
const E = makeEngine(B, hyp, { client: partit, majoria, total });
const podem = (keep, w) => (g) => { const mv = w * (1 - keep); g.ERC -= mv; g.COM += mv; };
export function validated() { const p = E.defaults(); Object.assign(p.hypotheses, { podemKeep: 0.5, podemWeight: 2.5, acLevel: 5, candidateEffect: 0, turnout: 50, turnoutBand: 2, eE: 0.25, eP: 0.38, localLists: B.loc }); return p; }
export function modelOnly() { const p = E.defaults(); Object.assign(p.hypotheses, { podemKeep: null, podemWeight: 2.5, acLevel: 0, candidateEffect: 0, turnout: B.turnoutModel, turnoutBand: 0, eE: 0, eP: 0, localLists: B.loc }); return p; }
const prep = (p) => { const q = structuredClone(p); q.hypotheses.signal = q.hypotheses.podemKeep == null ? null : podem(q.hypotheses.podemKeep, q.hypotheses.podemWeight); return q; };
export const controls = [
  ['hypotheses.podemKeep', 'H1 · Part del pes de Podem que es queda a ERC (0 = tot als Comuns)', 0, 1, 0.05, '', 'H1'],
  ['hypotheses.candidateEffect', "H2 · Efecte Suárez (punts d'ERC, presos de Comuns i PSC)", 0, 6, 0.5, 'p.', 'H2'],
  ['hypotheses.acLevel', 'H3 · Aliança Catalana (% vàlids)', 0, 12, 0.5, '%', 'H3'],
  ['hypotheses.turnout', 'Participació central (% cens)', 44, 60, 0.5, '%', 'P'],
  ['hypotheses.eE', "Mobilització: punts d'ERC per punt de participació", 0, 0.6, 0.01, '', 'M'],
  ['hypotheses.eP', 'Mobilització: punts del PSC per punt de participació', 0, 0.8, 0.01, '', 'M'],
];
export const COALICIONS = [['PSC sol', ['PSC']], ['PSC + ERC', ['PSC', 'ERC']], ['PSC + Comuns (majoria del mandat actual)', ['PSC', 'COM']], ['ERC + Comuns + CUP', ['ERC', 'COM', 'CUP']]];
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
export function scenario(params, { n = 2000 } = {}) {
  const P = partit, H = params.hypotheses, q = prep(params), pr = E.project(q);
  const sim = E.simulate(q, { n, coalitions: COALICIONS.map((c) => c[1]) });
  const seats = pr.seats, mine = seats[P] ?? 0;
  const vv = (pts, x = pr) => Math.max(0, Math.round((pts / 100) * x.municipalValid));
  const gapAt = (t) => { const z = structuredClone(params); z.hypotheses.turnout = t; const x = E.project(prep(z)); const g = E.gap(x.shares, x.blank, mine + 1); return g == null ? null : vv(g, x); };
  const g = E.gap(pr.shares, pr.blank, mine + 1);
  const keep = E.gap(pr.shares, pr.blank, mine); // negatiu: coixí del regidor actual
  // pas a pas acumulatiu
  const st = []; const cur = modelOnly(); cur.hypotheses.localLists = H.localLists;
  const add = (label, txt, fn) => { fn && fn(cur); const x = E.project(prep(cur)); st.push({ label, txt, pct: +x.shares[P].toFixed(1), seats: x.seats[P] ?? 0 }); };
  st.push({ label: 'Municipals 2023', txt: 'Punt de partida: 5 regidors.', pct: 16.7, seats: 5 });
  add('Model només amb dades (terra)', 'El 29N es llegeix com a bloc ERC + Comuns.');
  if (H.podemKeep != null) add('El 29N per a ERC', H.podemKeep === 0.5 ? 'La meitat del pes de Podem es queda a ERC.' : `El ${Math.round(H.podemKeep * 100)}% del pes de Podem es queda a ERC.`, (c) => { c.hypotheses.podemKeep = H.podemKeep; c.hypotheses.podemWeight = H.podemWeight; });
  if (H.candidateEffect) add('Efecte Suárez', `+${f1(H.candidateEffect)} punts, presos de Comuns i PSC.`, (c) => (c.hypotheses.candidateEffect = H.candidateEffect));
  if (H.acLevel) add(`Aliança Catalana al ${f1(H.acLevel)}%`, "Pren vot de Junts, Vox, PP i una mica d'ERC.", (c) => (c.hypotheses.acLevel = H.acLevel));
  add(`Participació del ${f1(H.turnout)}%`, H.turnout < B.turnoutModel ? 'Si vota menys gent, ERC perd més que la resta.' : 'Amb més participació, ERC hi guanya.', (c) => { c.hypotheses.turnout = H.turnout; c.hypotheses.eE = H.eE; c.hypotheses.eP = H.eP; });
  st.forEach((s, i) => (s.d = i ? +(s.pct - st[i - 1].pct).toFixed(1) : null));
  const fk = sim.forks[P];
  return {
    pct: +pr.shares[P].toFixed(1), vots: Math.round(vv(pr.shares[P]) / 10) * 10, ple: Object.fromEntries(Object.entries(seats).filter(([, v]) => v > 0)),
    forquilla: `${fk.seats[0]}–${fk.seats[1]}`, probMajoria: Math.round(sim.majority.PSC ?? 0), probSegona: Math.round(sim.second),
    falten: g == null ? null : { central: vv(g), baixa: gapAt(H.turnout - (H.turnoutBand || 2)), alta: gapAt(H.turnout + (H.turnoutBand || 2)) },
    coixi: keep == null ? null : vv(-keep), turnout: [H.turnout - (H.turnoutBand || 2), H.turnout + (H.turnoutBand || 2)],
    pas: st, shares: Object.fromEntries(Object.entries(pr.shares).map(([k, v]) => [k, +v.toFixed(2)])), hist: sim.hist, n,
    interval: fk.share.map((x) => +x.toFixed(1)), coalicions: COALICIONS.map((c, i) => [c[0], Math.round(sim.coalitions[i])]), ac: pr.shares.AC ? +pr.shares.AC.toFixed(2) : null,
    text: { afegeix: `${H.podemKeep == null ? 'regla de bloc ERC + Comuns' : `el ${Math.round(H.podemKeep * 100)}% del pes de Podem es queda a ERC`} · Aliança al ${f1(H.acLevel)}% · ${H.candidateEffect ? `efecte Suárez +${f1(H.candidateEffect)}` : 'sense efecte candidat'} · participació del ${f1(H.turnout - (H.turnoutBand || 2))}–${f1(H.turnout + (H.turnoutBand || 2))}%` },
  };
}
// compatibilitat amb el laboratori (scenario.js): delega
export const project = null;
