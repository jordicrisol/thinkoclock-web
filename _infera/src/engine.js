// INFERA · motor únic de projecció municipal (model S2 de _model) amb les hipòtesis com a DADES.
// Una fitxa per municipi (privat/<slug>/model.json) diu quines hipòtesis s'apliquen, en quin ordre i amb quins valors.
// El motor no sap res de cap municipi: tot surt de la fitxa i de les bases públiques (bases.json).
import MOTOR from '../../_model/sortida/motor_parametres.json';

export function dhondt(entries, other, seats) {
  const valid = entries.reduce((a, e) => a + e.votes, 0) + other;
  const ok = entries.filter((e) => e.votes > 0 && e.votes >= 0.05 * valid), q = [];
  ok.forEach((e) => { for (let d = 1; d <= seats; d++) q.push({ id: e.id, v: e.votes / d, t: e.votes }); });
  q.sort((a, b) => b.v - a.v || b.t - a.t);
  const out = {}; q.slice(0, seats).forEach((x) => (out[x.id] = (out[x.id] || 0) + 1)); return out;
}
export function shift(m, to, pts, from, cap = 0.6) {
  const src = from.filter((f) => f !== to && (m[f] ?? 0) > 0), tot = src.reduce((a, f) => a + m[f], 0);
  const t = tot ? Math.max(-(m[to] ?? 0), Math.min(pts, cap * tot)) : 0;
  src.forEach((f) => (m[f] -= (t * m[f]) / tot)); m[to] = (m[to] ?? 0) + t; return t;
}
const renorm = (m, blank) => { const t = Object.values(m).reduce((a, b) => a + b, 0), k = (100 - blank) / t; for (const f in m) m[f] *= k; };
const coef = (f) => MOTOR.coeficients[f]?.beta_generals ?? MOTOR.coeficients_comuns.beta_generals;
const ratio = (f) => MOTOR.ratio_entrada[f] ?? MOTOR.ratio_entrada_comuna;
const fmt = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');

// ---------- tipus d'hipòtesi ----------
// etapa 'base': canvien el model abans de projectar · etapa 'ajust': mouen vot després de projectar
export const TIPUS = {
  beta: { etapa: 'base', camp: 'valor' },                 // {familia, valor}: β propi d'una família
  senyal_podem: { etapa: 'base', camp: 'queda' },         // {pes, queda, comBloc?, cup?}: part del pes de Podem (ERC+Podem 29N) que es queda a ERC
  trasvas: { etapa: 'ajust', camp: 'punts' },             // {cap_a, des_de[] | '*', punts, maxim?}
  nivell: { etapa: 'ajust', camp: 'objectiu' },           // {candidatura, objectiu, des_de[], pesos?, part_psc?{fraccio,maxim}}
  retirada: { etapa: 'ajust', camp: 'punts' },            // {candidatura, punts | tot | fins_a (es queda en aquest %), a?{fam:fracció}} (la resta, abstenció)
  llista_local: { etapa: 'ajust', camp: 'fraccio' },      // {llista, fraccio, cap_a}
  participacio: { etapa: 'param', camp: 'central' },      // {central, banda}
  mobilitzacio: { etapa: 'ajust', camp: 'PSC' },          // {elasticitats{fam:e}, excloure[]}: e punts per punt de participació per sota del model
};
const actives = (F) => F.hipotesis.filter((h) => h.actiu !== false);

export function makeModel(F, B) {
  const T0 = B.turnoutModel, census = F.cens ?? B.census, nullRate = F.nuls ?? B.nullRate;
  const part = () => actives(F).find((h) => h.tipus === 'participacio') || { central: T0, banda: 0 };
  function project(Fx = F) {
    const H = actives(Fx), P = H.find((h) => h.tipus === 'participacio') || { central: T0, banda: 0 };
    const g = Object.fromEntries(B.fams.map((x) => [x.fam, x.g])), beta = {};
    const pod = H.find((h) => h.tipus === 'senyal_podem');
    if (pod && !pod.comBloc) { const mv = pod.pes * (1 - pod.queda); g.ERC -= mv; g.COM += mv; }
    else { const raw = g.ERC; const now = (g.ERC ?? 0) + (g.COM ?? 0), ref = (B.gn.ERC ?? 0) + (B.gn.COM ?? 0), R = ref ? now / ref : 1; g.ERC = (B.gn.ERC ?? 0) * R; g.COM = (B.gn.COM ?? 0) * R;
      if (pod) g.ERC = raw - pod.pes * (1 - pod.queda); } // comBloc: Comuns amb la regla del bloc i ERC amb el 29N directe
    if (pod?.cup) g.ERC -= pod.cup; // vot de la CUP (que no es presentava al 29N) dins d'ERC + Podem: no compta com a senyal d'ERC
    H.filter((h) => h.tipus === 'beta').forEach((h) => (beta[h.familia] = h.valor));
    const m = {};
    for (const x of B.fams) { if (!(Fx.oferta ?? {})[x.fam] || x.fam === 'LOC') continue;
      const v = x.m_prev > 0 ? x.m_prev + (beta[x.fam] ?? coef(x.fam)) * ((g[x.fam] ?? 0) - x.gn) : ratio(x.fam) * (g[x.fam] || x.a || 0);
      if (v > 0) m[x.fam] = v; }
    // llistes locals, una a una (poden treure regidor); les que tenen nom a la fitxa (p. ex. Primàries) el conserven
    const noms = Object.fromEntries(Object.entries(Fx.locals || {}).map(([k, i]) => [i, k]));
    (B.others || []).forEach((v, i) => (m[noms[i] || '_o' + i] = v));
    renorm(m, B.blank);
    const on = new Set(H.map((h) => h.id));
    for (const h of H) if (!(h.substituidaPer && on.has(h.substituidaPer))) apply(m, h, P, B);
    const mv = (census * P.central / 100) * (1 - nullRate);
    const seats = dhondt(Object.keys(m).map((f) => ({ id: f, votes: (m[f] / 100) * mv })), (B.blank / 100) * mv, Fx.regidors);
    return { shares: m, blank: B.blank, municipalValid: mv, seats, P };
  }
  const isLocal = (f) => f.startsWith('_o');
  function apply(m, h, P, Bb, dt = T0 - P.central) {
    const all = (x) => Object.keys(m).filter((f) => f !== x && !isLocal(f));
    const src = (d, x) => (d === '*' ? all(x) : d === 'tots' ? Object.keys(m).filter((f) => f !== x) : d);
    switch (h.tipus) {
      case 'trasvas': shift(m, h.cap_a, h.punts, src(h.des_de, h.cap_a), h.maxim ?? 0.6); break;
      case 'nivell': {
        const c = h.candidatura;
        if (h.pesos && h.pesos_mode === 'vot') { // pes × vot de cada font, sense límit (com el motor de Roses)
          const need = h.objectiu - (m[c] ?? 0), w = Object.entries(h.pesos).filter(([f]) => f !== c && m[f] > 0).map(([f, x]) => [f, x * m[f]]), tw = w.reduce((a, [, x]) => a + x, 0);
          w.forEach(([f, x]) => (m[f] -= need * x / tw)); m[c] = (m[c] ?? 0) + need; break; }
        if (h.pesos) { m[c] = 0; const tw = Object.entries(h.pesos).filter(([f]) => m[f] > 0).reduce((a, [, w]) => a + w, 0); for (const [f, w] of Object.entries(h.pesos)) if (m[f] > 0) { const t = Math.min(h.objectiu * w / tw, 0.6 * m[f]); m[f] -= t; m[c] += t; } break; }
        const need = h.objectiu - (m[c] ?? 0); if (need <= 0) break;
        let rest = need; if (h.part_psc) { const pp = Math.min(h.part_psc.maxim, need * h.part_psc.fraccio); shift(m, c, pp, ['PSC'], 0.9); rest -= pp; }
        if (h.des_de === 'tots') { const o = Object.keys(m).filter((f) => f !== c), t = o.reduce((a, f) => a + m[f], 0); o.forEach((f) => (m[f] -= rest * m[f] / t)); m[c] = (m[c] ?? 0) + rest; }
        else shift(m, c, rest, src(h.des_de, c), 0.9); break; }
      case 'retirada': { const c = h.candidatura; if (!(m[c] > 0)) break; const lost = h.tot ? m[c] : h.fins_a != null ? Math.max(0, m[c] - h.fins_a) : Math.min(h.punts, 0.6 * m[c]); m[c] -= lost; if (h.tot) delete m[c];
        for (const [f, fr] of Object.entries(h.a || {})) m[f] = (m[f] ?? 0) + lost * fr; renorm(m, Bb.blank); break; }
      case 'llista_local': { const mv = (m[h.llista] ?? 0) * h.fraccio; m[h.llista] -= mv; m[h.cap_a] = (m[h.cap_a] ?? 0) + mv; break; }
      case 'mobilitzacio': { if (!dt) break; const E = h.elasticitats, ex = new Set([...(h.excloure || []), ...Object.keys(E)]);
        const from = Object.keys(m).filter((f) => !ex.has(f) && (h.ambLocals || !isLocal(f)));
        for (const [f, e] of Object.entries(E)) { if (h.ambLocals) { const t = from.reduce((a, x) => a + m[x], 0), d = e * dt; from.forEach((x) => (m[x] -= d * m[x] / t)); m[f] += d; } else shift(m, f, e * dt, from); } break; }
    }
  }
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function simulate(pr, { n = 2000, coalitions = [] } = {}) {
    const r = rng(MOTOR.llavor), pick = (a) => a[Math.floor(r() * a.length)];
    const fams = Object.keys(pr.shares).filter((f) => !isLocal(f)), locs = Object.keys(pr.shares).filter(isLocal), POOL = MOTOR.errors_per_familia, BL = MOTOR.blocs_errors, cl = F.partit, maj = F.majoria;
    const sd = (x) => { const c = Math.min(99.5, Math.max(0.5, x)); return Math.sqrt(c * (100 - c)); };
    const S = {}, Pp = {}, hist = {}, mj = {}, co = coalitions.map(() => 0); let second = 0, first = 0;
    for (let i = 0; i < n; i++) {
      const b = BL[Math.floor(r() * BL.length)], v = {};
      for (const f of fams) { const z = b[f] ?? pick((POOL[f]?.length ?? 0) >= 15 ? POOL[f] : POOL._); v[f] = Math.max(0.05, pr.shares[f] + MOTOR.escala_errors * z * sd(pr.shares[f])); }
      for (const f of locs) v[f] = Math.max(0, pr.shares[f] + MOTOR.escala_errors * pick(POOL._) * sd(pr.shares[f]));
      renorm(v, pr.blank);
      const s = dhondt(Object.keys(v).map((f) => ({ id: f, votes: v[f] })), pr.blank, F.regidors);
      for (const f of fams) { (S[f] ??= []).push(s[f] ?? 0); (Pp[f] ??= []).push(v[f]); if ((s[f] ?? 0) >= maj) mj[f] = (mj[f] ?? 0) + 1; }
      hist[s[cl] ?? 0] = (hist[s[cl] ?? 0] ?? 0) + 1;
      const rank = fams.map((f) => [f, s[f] ?? 0, v[f]]).sort((a, b2) => b2[1] - a[1] || b2[2] - a[2]); if (rank[1]?.[0] === cl) second++; if (fams.reduce((a, f) => (v[f] > v[a] ? f : a), fams[0]) === cl) first++;
      coalitions.forEach((c, j) => { if (c.reduce((a, f) => a + (s[f] ?? 0), 0) >= maj) co[j]++; });
    }
    const q = (a, x) => { const s = [...a].sort((u, w) => u - w); return s[Math.min(s.length - 1, Math.floor(x * s.length))]; };
    return { n, hist, forks: Object.fromEntries(fams.map((f) => [f, { seats: [q(S[f], .1), q(S[f], .9)], share: [q(Pp[f], .1), q(Pp[f], .9)] }])),
      majority: Object.fromEntries(fams.map((f) => [f, 100 * (mj[f] ?? 0) / n])), second: 100 * second / n, first: 100 * first / n, coalitions: co.map((x) => 100 * x / n) };
  }
  function gap(pr, need, who = F.partit) {
    const has = (x) => { const o = { ...pr.shares }, others = Object.keys(o).filter((f) => f !== who), os = others.reduce((a, f) => a + o[f], 0);
      others.forEach((f) => (o[f] -= (x * o[f]) / os)); o[who] = (o[who] ?? 0) + x;
      return (dhondt(Object.keys(o).map((f) => ({ id: f, votes: o[f] })), pr.blank, F.regidors)[who] ?? 0) >= need; };
    let lo = -40, hi = 40; if (!has(hi)) return null;
    for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (has(md)) hi = md; else lo = md; } return hi;
  }
  return { project, simulate, gap, part };
}

// Text d'una hipòtesi amb els seus valors: «Aliança al {objectiu}%» → «Aliança al 10%»
export const omple = (t, h0) => { const h = h0.tipus === 'participacio' ? { ...h0, lo: h0.central - (h0.banda || 0), hi: h0.central + (h0.banda || 0) } : h0.tipus === 'beta' ? { ...h0, deu: Math.round(h0.valor * 10) } : h0.tipus === 'retirada' && h0.a?.ERC != null ? { ...h0, ERCp: Math.round(h0.a.ERC * 100) + '%' } : h0; return String(t || '').replace(/\{(\w+)\}/g, (m, k) => (h[k] == null ? m : typeof h[k] === 'number' ? (k === 'queda' || k === 'fraccio' ? Math.round(h[k] * 100) + '%' : fmt(h[k])) : h[k])); };

// Firma de les hipòtesis (valors i estat actiu, sense textos): si coincideix amb la de la simulació oficial de l'informe,
// les xifres que depenen de l'atzar (probabilitats, forquilles) es prenen d'aquella simulació, perquè l'informe surti idèntic.
export const firma = (H) => JSON.stringify(H.map(({ nom, nota, estat, resum, control, ...r }) => ({ ...r, actiu: r.actiu !== false })));

// Escenari complet: el que mostren el panell i l'informe del client
export function escenari(F, B, opts = {}) { const s = escenari0(F, B, opts); const fi = firma(F.hipotesis);
  const ref = (F.referencia || []).find((r) => r.firma === fi); if (ref) { const { pasPct, coal, ...v } = structuredClone(ref.valors); Object.assign(s, v); if (pasPct) s.pas.forEach((x, i) => { if (pasPct[i] != null) x.pct = pasPct[i]; }); s.pas.forEach((x, i) => (x.d = i ? +(x.pct - s.pas[i - 1].pct).toFixed(1) : null));
    if (coal) s.coalicions = (F.coalicions || []).map((c, i) => [c[0], coal[i]]); if (v.pct != null) s.shares[F.partit] = v.pct; s.oficial = ref.onsom ? 'onsom' : 'terra'; } return s; }
function escenari0(F, B, { n = 2000 } = {}) {
  const M = makeModel(F, B), pr = M.project(), P = F.partit, mine = pr.seats[P] ?? 0;
  const target = F.objectiu === 'seguent' ? mine + 1 : F.majoria;
  const sim = M.simulate(pr, { n, coalitions: (F.coalicions || []).map((c) => c[1]) });
  const vv = (pts, x = pr) => Math.max(0, Math.round((pts / 100) * x.municipalValid));
  const Pt = pr.P, band = Pt.banda || 2;
  const at = (t) => { const G = structuredClone(F); const p = G.hipotesis.find((h) => h.tipus === 'participacio'); if (p) p.central = t; const x = makeModel(G, B).project(); const g = M.gap(x, target); return g == null ? null : vv(g, x); };
  const g = M.gap(pr, target), keep = M.gap(pr, mine);
  // pas a pas: s'activen les hipòtesis acumulativament, en l'ordre dels passos de la fitxa
  const pas = [{ label: F.passos[0].label, txt: F.passos[0].txt, pct: F.real2023.pct, seats: F.real2023.regidors, d: null }];
  const on = new Set();
  for (const st of F.passos.slice(1)) {
    if (st.nomesSi) { const [a, b] = st.nomesSi.split('.'); const h = F.hipotesis.find((x) => x.id === a); if (!h || h.actiu === false || !h[b]) continue; }
    (st.ids || []).forEach((id) => on.add(id));
    if ((st.ids || []).length && !(st.ids || []).some((id) => F.hipotesis.find((h) => h.id === id && h.actiu !== false))) continue;
    const G = structuredClone(F); G.hipotesis = G.hipotesis.map((h) => ({ ...h, actiu: h.actiu !== false && on.has(h.id) }));
    const x = makeModel(G, B).project(); const hh = Object.fromEntries(F.hipotesis.map((h) => [h.id, h]));
    pas.push({ label: st.label.replace(/\{(\w+)\.(\w+)\}/g, (m, a, b) => omple(`{${b}}`, hh[a] || {})), txt: (st.txt || '').replace(/\{(\w+)\.(\w+)\}/g, (m, a, b) => omple(`{${b}}`, hh[a] || {})), pct: +(x.shares[P] ?? 0).toFixed(1), seats: x.seats[P] ?? 0 });
  }
  pas.forEach((s, i) => (s.d = i ? +(s.pct - pas[i - 1].pct).toFixed(1) : null));
  const fk = sim.forks[P];
  return {
    pct: +(pr.shares[P] ?? 0).toFixed(1), vots: Math.round(vv(pr.shares[P] ?? 0) / 10) * 10,
    ple: Object.fromEntries(Object.entries(pr.seats).filter(([, v]) => v > 0)), forquilla: `${fk.seats[0]}–${fk.seats[1]}`,
    probMajoria: Math.round(sim.majority[F.partitMajoria || P] ?? 0), probSegona: Math.round(sim.second), probPrimera: Math.round(sim.first),
    falten: g == null ? null : { central: vv(g), baixa: at(Pt.central - band), alta: at(Pt.central + band) }, coixi: keep == null ? null : vv(-keep),
    turnout: [Pt.central - (Pt.banda || 0), Pt.central + (Pt.banda || 0)], pas, n, hist: sim.hist,
    shares: Object.fromEntries(Object.entries(pr.shares).map(([k, v]) => [k, +v.toFixed(2)])), interval: fk.share.map((x) => +x.toFixed(1)), forquilles: Object.fromEntries(Object.entries(sim.forks).map(([f, x]) => [f, x.seats])),
    coalicions: (F.coalicions || []).map((c, i) => [c[0], Math.round(sim.coalitions[i])]),
    afegeix: actives(F).filter((h) => h.resum && !(h.tipus === 'trasvas' && !h.punts)).map((h) => omple(h.resum, h)).join(' · '),
  };
}
