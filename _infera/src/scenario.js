// Calcula un escenari complet amb el motor d'un municipi: el que mostren el panell i l'informe del client.
export const get = (o, k) => k.split('.').reduce((a, x) => a?.[x], o);
export const set = (o, k, v) => { const p = k.split('.'); const l = p.pop(); p.reduce((a, x) => a[x], o)[l] = v; };
export function scenario(M, params, { n = 2000 } = {}) {
  if (M.scenario) return M.scenario(params, { n });
  const P = M.partit, H = params.hypotheses;
  const pr = M.project(M.input, params);
  const sim = M.simulate(M.input, params, { n, seed: 20270528, scale: 1 });
  const votes = (sh) => Math.round((sh / 100) * pr.municipalValid);
  const gapAt = (t) => { const q = structuredClone(params); q.hypotheses.turnout = t; const x = M.project(M.input, q); const g = M.gapToMajority(x.shares, x.blank, M.majoria); return g == null ? null : Math.max(0, Math.round((g / 100) * x.municipalValid)); };
  const g = M.gapToMajority(pr.shares, pr.blank, M.majoria);
  // pas a pas acumulatiu
  const base = M.modelOnly(); base.hypotheses.turnout = H.turnout; base.hypotheses.turnoutBand = H.turnoutBand; base.hypotheses.turnoutEffect = 0; base.hypotheses.localLists = H.localLists;
  const pas = []; const cur = structuredClone(base);
  for (const [label, keys] of M.steps) {
    if (!keys) { pas.push({ label, pct: +pr.steps[0].psc.toFixed(1) }); continue; }
    keys.forEach((k) => set(cur, k, get(params, k)));
    const x = M.project(M.input, cur); pas.push({ label, pct: +(x.shares[P] ?? 0).toFixed(1) });
  }
  pas.forEach((s, i) => (s.d = i ? +(s.pct - pas[i - 1].pct).toFixed(1) : null));
  const f = sim.forks[P] || { seats: [0, 0] };
  return {
    pct: +(pr.shares[P] ?? 0).toFixed(1), vots: Math.round(votes(pr.shares[P] ?? 0) / 100) * 100,
    ple: Object.fromEntries(Object.entries(pr.seats).filter(([, v]) => v > 0)),
    forquilla: `${f.seats[0]}–${f.seats[1]}`, probMajoria: Math.round(sim.majorityShare),
    falten: g == null ? null : { central: Math.max(0, Math.round((g / 100) * pr.municipalValid)), baixa: gapAt(H.turnout - H.turnoutBand), alta: gapAt(H.turnout + H.turnoutBand) },
    turnout: [H.turnout - H.turnoutBand, H.turnout + H.turnoutBand], pas,
    shares: Object.fromEntries(Object.entries(pr.shares).map(([k, v]) => [k, +v.toFixed(1)])),
    hist: sim.pscSeatsHist, n: sim.n, interval: sim.forks[P] ? sim.forks[P].share.map((x) => +x.toFixed(1)) : null,
    text: M.describe ? M.describe(params) : null,
  };
}
