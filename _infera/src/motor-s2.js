// Motor S2 de Think O'Clock en JavaScript, genèric per a qualsevol municipi del panel (_model).
// ŷ_f = municipal anterior_f + β_f · (generals recents_f − generals anteriors_f); famílies noves: ràtio · generals.
// Després: llistes locals, blanc de 2023, normalització, hipòtesis de l'equip, mobilització diferencial i D'Hondt (barrera 5%).
// Incertesa: bootstrap per blocs dels errors fora de mostra (com el simulador v2.1).
import MOTOR from '../../_model/sortida/motor_parametres.json';

export function dhondt(entries, other, seats) {
  const valid = entries.reduce((a, e) => a + e.votes, 0) + other;
  const ok = entries.filter((e) => e.votes >= 0.05 * valid && e.votes > 0);
  const q = []; ok.forEach((e) => { for (let d = 1; d <= seats; d++) q.push({ id: e.id, v: e.votes / d, t: e.votes }); });
  q.sort((a, b) => b.v - a.v || b.t - a.t);
  const out = {}; q.slice(0, seats).forEach((x) => (out[x.id] = (out[x.id] || 0) + 1)); return out;
}
// mou `pts` punts cap a `to` des de `from`, proporcionalment (màx. `cap` del total de les fonts)
export function shift(m, to, pts, from, cap = 0.6) {
  const src = from.filter((f) => (m[f] ?? 0) > 0), tot = src.reduce((a, f) => a + m[f], 0);
  const t = tot ? Math.max(-(m[to] ?? 0), Math.min(pts, cap * tot)) : 0;
  src.forEach((f) => (m[f] -= (t * m[f]) / tot)); m[to] = (m[to] ?? 0) + t; return t;
}
const renorm = (m, blank) => { const t = Object.values(m).reduce((a, b) => a + b, 0), k = (100 - blank) / t; for (const f in m) m[f] *= k; };

// B: bases del municipi (build_data.py) · p: { beta:{fam}, hypotheses:{...} } · hyp(m, p, B): hipòtesis pròpies del municipi
export function makeEngine(B, hyp, { client, majoria, total }) {
  const coef = (f) => MOTOR.coeficients[f]?.beta_generals ?? MOTOR.coeficients_comuns.beta_generals;
  const ratio = (f) => MOTOR.ratio_entrada[f] ?? MOTOR.ratio_entrada_comuna;
  const defaults = () => ({ beta: Object.fromEntries(B.fams.map((x) => [x.fam, +coef(x.fam).toFixed(4)])), hypotheses: {} });
  function project(p) {
    const H = p.hypotheses, g = Object.fromEntries(B.fams.map((x) => [x.fam, x.g]));
    if (H.signal) H.signal(g, B, H); else if (B.bloc) { // regla del motor: ERC i Comuns com a bloc
      const now = (g.ERC ?? 0) + (g.COM ?? 0), ref = (B.gn.ERC ?? 0) + (B.gn.COM ?? 0), R = ref ? now / ref : 1; g.ERC = (B.gn.ERC ?? 0) * R; g.COM = (B.gn.COM ?? 0) * R; }
    const m = {}; const steps = [];
    for (const x of B.fams) { if (!x.ran || x.fam === 'LOC') continue;
      let v = x.m_prev > 0 ? x.m_prev + (p.beta[x.fam] ?? coef(x.fam)) * ((g[x.fam] ?? 0) - x.gn) : ratio(x.fam) * (g[x.fam] || x.a || 0);
      v = Math.max(0, v); if (v > 0) m[x.fam] = v; }
    m.LOC = H.localLists ?? B.loc; renorm(m, B.blank);
    steps.push(['model', { ...m }]);
    hyp(m, p, B, steps);
    const t = H.turnout ?? B.turnoutModel, mv = (B.census * t / 100) * (1 - B.nullRate);
    const entries = Object.keys(m).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: (m[f] / 100) * mv }));
    const seats = dhondt(entries, ((B.blank + (m.LOC ?? 0)) / 100) * mv, total);
    return { shares: m, blank: B.blank, municipalValid: mv, seats, steps };
  }
  // punts que li falten a `who` per al regidor `need`, presos proporcionalment de la resta
  function gap(shares, blank, need, who = client) {
    const has = (x) => { const o = { ...shares }, others = Object.keys(o).filter((f) => f !== who), os = others.reduce((a, f) => a + o[f], 0);
      others.forEach((f) => (o[f] -= (x * o[f]) / os)); o[who] = (o[who] ?? 0) + x;
      return (dhondt(Object.keys(o).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: o[f] })), blank + (o.LOC ?? 0), total)[who] ?? 0) >= need; };
    let lo = -40, hi = 40; if (!has(hi)) return null;
    for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (has(md)) hi = md; else lo = md; } return hi;
  }
  function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function simulate(p, { n = 2000, seed = MOTOR.llavor, coalitions = [] } = {}) {
    const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)], base = project(p), H = p.hypotheses;
    const fams = Object.keys(base.shares).filter((f) => f !== 'LOC'), POOL = MOTOR.errors_per_familia, BL = MOTOR.blocs_errors;
    const sd = (x) => { const c = Math.min(99.5, Math.max(0.5, x)); return Math.sqrt(c * (100 - c)); };
    const S = {}, P = {}, hist = {}, maj = {}, coal = coalitions.map(() => 0); let second = 0;
    for (let i = 0; i < n; i++) {
      const b = BL[Math.floor(r() * BL.length)], v = {};
      for (const f of fams) { const z = b[f] ?? pick((POOL[f]?.length ?? 0) >= 15 ? POOL[f] : POOL._); v[f] = Math.max(0.05, base.shares[f] + MOTOR.escala_errors * z * sd(base.shares[f])); }
      v.LOC = Math.max(0, (base.shares.LOC ?? 0) + MOTOR.escala_errors * pick(POOL._) * sd(base.shares.LOC ?? 0));
      renorm(v, base.blank);
      if (H.turnoutBand && B.mobilise) B.mobilise(v, H, H.turnout - (H.turnout + (2 * r() - 1) * H.turnoutBand));
      const s = dhondt(fams.map((f) => ({ id: f, votes: v[f] })), base.blank + v.LOC, total);
      for (const f of fams) { (S[f] ??= []).push(s[f] ?? 0); (P[f] ??= []).push(v[f]); if ((s[f] ?? 0) >= majoria) maj[f] = (maj[f] ?? 0) + 1; }
      const c = s[client] ?? 0; hist[c] = (hist[c] ?? 0) + 1;
      const rank = fams.map((f) => [f, s[f] ?? 0, v[f]]).sort((a, b) => b[1] - a[1] || b[2] - a[2]); if (rank[1]?.[0] === client) second++;
      coalitions.forEach((cl, j) => { if (cl.reduce((a, f) => a + (s[f] ?? 0), 0) >= majoria) coal[j]++; });
    }
    const q = (a, x) => { const s = [...a].sort((u, w) => u - w); return s[Math.min(s.length - 1, Math.floor(x * s.length))]; };
    const forks = Object.fromEntries(fams.map((f) => [f, { seats: [q(S[f], .1), q(S[f], .9)], share: [q(P[f], .1), q(P[f], .9)], median: q(S[f], .5) }]));
    return { n, hist, forks, majority: Object.fromEntries(fams.map((f) => [f, 100 * (maj[f] ?? 0) / n])), second: 100 * second / n, coalitions: coal.map((x) => 100 * x / n) };
  }
  return { project, simulate, gap, defaults };
}
