// INFERA · panell central: dades electorals globals i gestor de cada municipi (correlacions i hipòtesis).
import { labHTML, wireLab } from './lab.js';
import { escenari, omple, TIPUS as HT } from './engine.js';
import { col, nom, n0, n1, n2, pc, sg, esc, initTip, hbars, lines, hemicycle, ramp, table } from './lib.js';
const $ = (s, r = document) => r.querySelector(s);
const TIPUS = { dada: 'Estimat amb dades', suposit: "Supòsit de l'equip", pendent: 'Pendent de calibrar' };
const FAMS = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX', 'CUP', 'CS'];

export function render(D, FITXES = {}, BASES = {}) {
  const G = D.global, M = D.municipis;
  document.body.innerHTML = `<header class="top"><a class="brand" href="#global"><b>INFER<span>A</span></b><small>Think O'Clock · intel·ligència electoral</small></a>
    <nav class="nav" id="nav"></nav><span class="sp"></span><span class="meta">Dades: ${esc(D.generat)}</span></header><main id="main"></main>`;
  initTip();
  const nav = () => { const h = location.hash || '#global';
    $('#nav').innerHTML = `<a href="#global" class="${h === '#global' ? 'on' : ''}">Visió global</a><a href="#municipis" class="${h === '#municipis' ? 'on' : ''}">Municipis</a>` +
      M.map((m) => `<a href="#m/${m.slug}" class="${h === '#m/' + m.slug ? 'on' : ''}"><span class="dot" style="background:${col(m.partit)}"></span>${esc(m.nom)}</a>`).join('');
    const main = $('#main');
    if (h.startsWith('#m/')) main.innerHTML = muni(M.find((m) => m.slug === h.slice(3)) || M[0]);
    else if (h === '#municipis') main.innerHTML = llista();
    else main.innerHTML = global();
    wire(main); scrollTo(0, 0); };
  addEventListener('hashchange', nav); nav();

  // ======================= VISIÓ GLOBAL =======================
  function global() {
    const k = G.kpi;
    const tipCol = { M: col('PSC'), G: '#c9c6be', A: '#7f8c9a', E: '#4a4f57', P: '#4a4f57' };
    const yrs = []; for (let y = 1977; y <= 2026; y++) yrs.push(y);
    const cw = 13, lab = 92, W = lab + yrs.length * cw + 10;
    let cov = ''; G.cobertura.forEach((c, i) => { const y0 = i * 22; cov += `<text x="0" y="${y0 + 15}" class="lbl">${esc(c.nom)}</text>`;
      const by = {}; c.ids.forEach((id) => { const a = +id.slice(1, 5); (by[a] ||= []).push(id[0]); });
      Object.entries(by).forEach(([a, ts]) => ts.forEach((t, j) => cov += `<rect x="${lab + (a - 1977) * cw + 1}" y="${y0 + 3 + j * 5}" width="${cw - 2}" height="${ts.length > 1 ? 14 / ts.length - 1 : 14}" rx="2" fill="${tipCol[t]}" data-tip="<b>${esc(c.nom)}</b> · ${a}: ${ts.map((x) => ({ M: 'municipals', G: 'generals', A: 'autonòmiques', E: 'europees' }[x])).join(', ')}"/>`)); });
    [1979, 1987, 1995, 2003, 2011, 2019, 2026].forEach((y) => cov += `<text x="${lab + (y - 1977) * cw + cw / 2}" y="${G.cobertura.length * 22 + 14}" text-anchor="middle" class="ax">${y}</text>`);
    const order = ['PSC', 'ERC', 'COM', 'JUN', 'PP', 'VOX', 'ALT'];
    let r29 = ''; const bw = 520; G.r29.slice().sort((a, b) => (b.pct.PSC || 0) - (a.pct.PSC || 0)).forEach((m, i) => { let x = 110; const y = i * 30;
      r29 += `<text x="0" y="${y + 18}" class="lbl">${esc(m.nom)}</text>`;
      order.forEach((f) => { const v = f === 'ALT' ? 100 - order.slice(0, -1).reduce((t, g) => t + (m.pct[g] || 0), 0) : (m.pct[f] || 0); const w = bw * v / 100; if (w <= 0) return;
        r29 += `<rect x="${x}" y="${y + 5}" width="${Math.max(0, w - 2)}" height="18" rx="2" fill="${col(f)}" data-tip="<b>${esc(m.nom)} · ${nom(f)}</b>: ${pc(v)}"/>`; if (v > 7) r29 += `<text x="${x + 4}" y="${y + 18}" style="fill:#111;font-size:11px;font-weight:700">${n0(v)}</text>`; x += w; });
      r29 += `<text x="${110 + bw + 8}" y="${y + 18}" class="ax">${pc(m.participacio)}</text>`; });
    const mat = G.matriu.slice(0, 10);
    const corrCols = [['transversal', 'Transversal'], ['persistencia', 'Persistència'], ['longitudinal', 'Longitudinal'], ['beta_sense_constant', 'β generals→mun.']];
    let heat = `<text x="70" y="12" class="ax"></text>`; corrCols.forEach(([k, t], j) => heat += `<text x="${100 + j * 110 + 50}" y="14" text-anchor="middle" class="ax">${t}</text>`);
    G.correlacions.filter((r) => r.fam !== 'CS').forEach((r, i) => { const y = 22 + i * 30; heat += `<text x="0" y="${y + 19}" class="lbl">${nom(r.fam)}</text><text x="56" y="${y + 19}" class="ax">n=${r.n}</text>`;
      corrCols.forEach(([k], j) => { const v = r[k]; heat += `<rect x="${100 + j * 110}" y="${y}" width="106" height="27" rx="4" fill="${ramp('#c9a84c', Math.max(0, Math.min(1, v)))}" data-tip="<b>${nom(r.fam)}</b> · ${esc(corrCols[j][1])}: ${n2(v)}"/><text x="${100 + j * 110 + 53}" y="${y + 18}" text-anchor="middle" style="fill:${v > .55 ? '#111' : 'var(--ink)'};font-weight:700">${n2(v)}</text>`; }); });
    const fams = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX'];
    return `<section class="hero"><div><div class="eyebrow">Visió global</div><h1>Totes les dades,<br><em>una sola lectura</em></h1><p class="lead">Dossiers electorals oficials, resultats del 29N, el motor estadístic de projecció i els informes de cada municipi, en un sol panell.</p></div>
      <div class="kpis">${[[k.municipis, 'municipis al model'], [n0(k.eleccions), 'eleccions harmonitzades'], [n0(k.seccions), 'seccions censals'], [n0(k.registresSeccio), 'registres secció × elecció × partit'], [k.simuladors, 'simuladors municipals'], [n2(k.mae) + ' pp', 'error mitjà del motor fora de mostra']].map(([v, l]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('')}</div></section>
    <div class="grid">
      <div class="card c12"><h2>Cobertura: quines eleccions tenim</h2><p class="q">Cada quadre és una elecció disponible secció per secció. Passa-hi per sobre per veure-la.</p>
        <div class="legend">${[['M', 'Municipals'], ['G', 'Generals'], ['A', 'Autonòmiques'], ['E', 'Europees']].map(([t, l]) => `<span><i style="background:${tipCol[t]}"></i>${l}</span>`).join('')}</div>
        <svg viewBox="0 0 ${W} ${G.cobertura.length * 22 + 20}">${cov}</svg></div>
      <div class="card c7"><h2>El 29N, municipi per municipi</h2><p class="q">Vot per família política sobre vots vàlids; a la dreta, la participació.</p>
        <div class="legend">${order.map((f) => `<span><i style="background:${col(f)}"></i>${nom(f)}</span>`).join('')}</div><svg viewBox="0 0 ${110 + bw + 50} ${G.r29.length * 30}">${r29}</svg></div>
      <div class="card c5"><h2>Error del motor per municipi</h2><p class="q">Error mitjà absolut (punts) del model S2 en les municipals passades que no havia vist.</p>
        ${hbars(Object.entries(G.errorMun).sort((a, b) => a[1] - b[1]).map(([m, v]) => ({ label: (G.cobertura.find((c) => c.slug === m) || {}).nom || m, v, color: '#c9a84c', txt: n2(v) })), { w: 460, rowH: 24, lab: 100, fmt: n2 })}</div>
      <div class="card c6"><h2>Correlacions per família</h2><p class="q">Transversal: generals vs municipals entre municipis. Persistència: municipal anterior vs actual. Longitudinal: canvis a les generals vs canvis a les municipals. β: quants punts del canvi a les generals arriben a les municipals.</p>
        <svg viewBox="0 0 ${100 + 4 * 110} ${22 + 6 * 30}">${heat}</svg></div>
      <div class="card c6"><h2>Generals → municipals</h2><p class="q">Cada punt és un partit en una municipal (1983–2023). Tria la família i el municipi a destacar.</p>
        <div class="chips" id="sc-f">${fams.map((f, i) => `<button class="chip ${i ? '' : 'on'}" data-f="${f}"><i style="background:${col(f)}"></i>${nom(f)}</button>`).join('')}</div>
        <div class="chips" id="sc-m"><button class="chip on" data-m="">Tots</button>${G.cobertura.map((c) => `<button class="chip" data-m="${c.slug}">${esc(c.nom)}</button>`).join('')}</div><div id="scatter"></div></div>
      <div class="card c6"><h2>Quin mètode falla menys</h2><p class="q">Error mitjà (punts) dels mètodes provats a cegues amb les municipals de 1995 a 2023. El motor actual és el primer.</p>
        ${hbars(mat.map((m, i) => ({ label: m.model, v: m.mae, color: i ? '#5a5d63' : '#c9a84c', txt: n2(m.mae), tip: `<b>${esc(m.model)}</b><br>Error: ${n2(m.mae)} pp · regidors mal assignats: ${n2(m.regidors)} per ple` })), { w: 620, rowH: 24, lab: 330, fmt: n2, max: 4.2 })}</div>
      <div class="card c6"><h2>Error per any electoral</h2><p class="q">El motor (S2) contra repetir la municipal anterior i contra el simulador antic.</p>
        ${lines([{ label: 'Motor S2', color: '#c9a84c', pts: G.errorAny.map((r) => [r.any, r.S2]) }, { label: 'Persistència', color: '#8a8d93', dash: true, pts: G.errorAny.map((r) => [r.any, r.pers]) }, { label: 'Simulador antic', color: '#4a6a8a', pts: G.errorAny.map((r) => [r.any, r.G]) }], { w: 560, h: 240, ymin: 2, ymax: 7, yt: [2, 3, 4, 5, 6, 7], yfmt: (v) => v + ' pp', xt: G.errorAny.map((r) => r.any) })}</div>
      <div class="card c12"><h2>Mobilització diferencial</h2><p class="q">${esc(G.mobilitzacio.lectura)}</p>
        ${table(['Especificació', 'efecte', 'error', 'p', 'n'], [['Efectes fixos de municipi (principal)', G.mobilitzacio.principal], ['Sense efectes fixos', G.mobilitzacio.comprovacions.sense_efectes_fixos], ["Efectes fixos d'any", G.mobilitzacio.comprovacions.efectes_fixos_any], ['Només Baix Llobregat', G.mobilitzacio.comprovacions.baix_llobregat]].map(([t, r]) => [t, n2(r.e), n2(r.se), `<span style="color:${r.p < .05 ? 'var(--ok)' : 'var(--warn)'}">${n2(r.p)}</span>`, r.n]))}
        <p class="note">Calibratge: amb l'escala 1,0, el ${n0(G.calibratge.find((c) => c.scale === 1).cobertura_vot * 100)}% dels resultats reals queden dins l'interval del 80% (vot) i el ${n0(G.calibratge.find((c) => c.scale === 1).cobertura_regidors * 100)}% (regidors).</p></div>
    </div>`;
  }
  function scatter(f, m) {
    const pts = G.punts.filter((p) => p[1] === f); const mx = Math.ceil(Math.max(...pts.flatMap((p) => [p[3], p[4]])) / 10) * 10;
    const w = 520, h = 360, L = 40, B = 30, X = (v) => L + (w - L - 10) * v / mx, Y = (v) => h - B - (h - B - 10) * v / mx;
    let o = `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(mx)}" y2="${Y(mx)}" stroke="var(--line2)" stroke-dasharray="4 4"/>`;
    for (let t = 0; t <= mx; t += 10) o += `<line x1="${L}" x2="${w - 10}" y1="${Y(t)}" y2="${Y(t)}" class="gr"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="ax">${t}</text><text x="${X(t)}" y="${h - 12}" text-anchor="middle" class="ax">${t}</text>`;
    pts.sort((a, b) => (a[0] === m) - (b[0] === m)).forEach((p) => { const on = !m || p[0] === m; o += `<circle cx="${X(p[3])}" cy="${Y(p[4])}" r="${on && m ? 6 : 4.5}" fill="${on ? col(f) : 'var(--line2)'}" opacity="${on ? .9 : .5}" stroke="var(--panel)" stroke-width="1.5" data-tip="<b>${esc((G.cobertura.find((c) => c.slug === p[0]) || {}).nom)} ${p[2]}</b> · ${nom(f)}<br>Generals: ${pc(p[3])} → Municipals: ${pc(p[4])}"/>`; });
    o += `<text x="${w - 10}" y="${h - 1}" text-anchor="end" class="ax">vot a les generals anteriors (%)</text><text x="${L}" y="4" class="ax">vot a les municipals (%)</text>`;
    const r = G.correlacions.find((x) => x.fam === f);
    return `<svg viewBox="0 0 ${w} ${h}">${o}</svg><p class="note">Diagonal: el mateix vot a les dues eleccions. ${r ? `Correlació transversal ${n2(r.transversal)} · β ${n2(r.beta_sense_constant)}.` : ''}</p>`;
  }

  // ======================= LLISTA DE MUNICIPIS =======================
  function llista() {
    const amb = new Set(M.map((m) => m.mun));
    return `<section class="hero" style="grid-template-columns:1fr"><div><div class="eyebrow">Municipis</div><h1>Gestor de <em>municipis</em></h1><p class="lead">Cada municipi amb informe tancat té el seu gestor (correlacions, hipòtesis i projecció) i la seva pàgina de client a infera/&lt;municipi&gt;.</p></div></section>
      <div class="mcards">${M.map((m) => `<a class="mc" href="#m/${m.slug}"><span class="bar" style="background:${col(m.partit)}"></span><span class="badge ok">● ${esc(m.estat)}</span><h4>${esc(m.nom)}</h4><div class="cl">${esc(m.client)} · ${esc(m.candidat)}</div>
        <div class="row">${(() => { const F = FITXES[m.slug], sc = escenari(F, BASES[F.mun], { n: 300 }); return `<div><b>${sc.ple[m.partit] || 0}</b><span>regidors ${esc(m.partit)} (informe)</span></div><div><b>${esc((F.foto || [])[2] || '')}</b><span>desitjable</span></div><div><b>${F.hipotesis.length}</b><span>hipòtesis</span></div>`; })()}</div></a>`).join('')}</div>
      <div class="sec"><h3>Simuladors sense informe tancat</h3><span class="ln"></span></div>
      <div class="others">${G.cobertura.filter((c) => c.simulador && !amb.has(c.slug)).map((c) => `<a href="https://thinkoclock.eu/${c.simulador}/" target="_blank" rel="noopener">${esc(c.nom)} ↗</a>`).join('')}</div>
      <div class="sec"><h3>Al model, sense simulador</h3><span class="ln"></span></div>
      <div class="others">${G.cobertura.filter((c) => !c.simulador).map((c) => `<span class="badge">${esc(c.nom)}</span>`).join(' ')}</div>`;
  }

  // ======================= GESTOR D'UN MUNICIPI =======================
  function muni(m) {
    const F0 = FITXES[m.slug], B = BASES[F0.mun], SC0 = escenari(F0, B, { n: 800 });
    const cp = m.partit, mod = m.model.cand[cp] || {};
    const famsH = ORDH(m.historia);
    const hist = lines(famsH.map((f) => ({ label: nom(f), color: col(f), pts: Object.entries(m.historia[f]).map(([y, v]) => [+y, v]).filter((p) => p[1] > 0) })), { w: 1240, h: 300, ymin: 0, ymax: 60, yt: [0, 15, 30, 45, 60], xt: [1987, 1995, 2003, 2011, 2019, 2023] });
    const cmp = Object.keys(m.model.cand).filter((f) => m.model.cand[f].pct > 1 || SC0.ple[f]).map((f) => { const c = m.model.cand[f];
      return { f, real: (m.historia[f] || {})[2023], g: m.generals29n[f], mod: c.pct, p10: c.p10, p90: c.p90, reg: c.reg, eq: SC0.ple[f] || 0 }; });
    const dot = cmpChart(cmp);
    const bl = Object.entries(m.betaLocal).filter(([f]) => FAMS.includes(f));
    const beta = betaChart(bl.map(([f, v]) => ({ f, ...v, g: m.betaGlobal[f] })));
    const mor = m.moran['2023'] || {};
    const cs = m.corrSeccio['2023'] || {};
    const csRows = Object.keys(cs).filter((f) => f !== 'CS').map((f) => [nom(f), n2(cs[f].t), n2(cs[f].p), cs[f].l == null ? '—' : n2(cs[f].l), mor[f] ? `${n2(mor[f].I)} <span style="color:${mor[f].p < .05 ? 'var(--ok)' : 'var(--ink3)'}">${mor[f].p < .05 ? '●' : '○'}</span>` : '—', m.errorFam[f] != null ? n2(m.errorFam[f]) : '—']);
    const bt = lines([{ label: 'Real', color: col(cp), pts: m.backtest.map((r) => [r[0], r[1]]) }, { label: 'Motor', color: '#8a8d93', dash: true, pts: m.backtest.map((r) => [r[0], r[2]]) }], { w: 520, h: 220, ymin: 0, ymax: 60, yt: [0, 20, 40, 60], xt: m.backtest.map((r) => r[0]) });
    const ph = m.participacioHist; const part = lines([{ label: 'Municipals', color: col(cp), pts: ph.filter((x) => x.id[0] === 'M').map((x) => [x.any, x.p]) }, { label: 'Generals', color: '#8a8d93', pts: ph.filter((x) => x.id[0] === 'G').map((x) => [x.any, x.p]).concat(m.r29 ? [[2026.9, m.r29.participacio]] : []) }],
      { w: 560, h: 240, ymin: 30, ymax: 90, yt: [30, 50, 70, 90], xt: [1979, 1991, 2003, 2015, 2027], xmax: 2028, band: { x0: 2026.6, x1: 2027.4, y0: m.participacio.min, y1: m.participacio.max, color: '#c9a84c', tip: `<b>Equip</b>: ${m.participacio.min}–${m.participacio.max}%` }, marks: [{ x: 2027, y: m.participacio.model, color: '#8a8d93', tip: `<b>Model T1</b>: ${pc(m.participacio.model)}` }] });
    const dist = Object.entries(mod.dist || {}).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]);
    const dmax = Math.max(...dist.map((d) => d[1])); const dw = 520;
    let hist2 = ''; dist.forEach(([k, v], i) => { const bh = 140 * v / dmax, x = 30 + (k - dist[0][0]) * ((dw - 40) / (dist.length + 1)); const bwid = (dw - 40) / (dist.length + 1) - 3;
      hist2 += `<rect x="${x}" y="${150 - bh}" width="${bwid}" height="${bh}" rx="3" fill="${k >= m.majoria ? col(cp) : ramp(col(cp), .5)}" data-tip="<b>${k} regidors</b>: ${pc(v * 100)} dels escenaris"/><text x="${x + bwid / 2}" y="166" text-anchor="middle" class="ax">${k}</text>`; });
    return `<section class="mhead"><div class="t"><div class="eyebrow" style="color:${col(cp)}">${esc(m.client)} · ${esc(m.estat)} · ${esc(m.data)}</div><h1>${esc(m.nom)}</h1><div class="who">${esc(m.candidat)} · ple de ${m.ple} (majoria ${m.majoria}) · ${m.seccions} seccions</div></div>
      ${m.informe ? `<a class="btn" href="./${m.slug}/" target="_blank" rel="noopener">Informe del client ↗</a>` : '<span class="badge">Informe interactiu en preparació</span>'}<a class="btn g" href="${m.simulador}" target="_blank" rel="noopener">Simulador ↗</a></section>
    <div class="grid">
      ${labHTML(m)}
      <div class="card c5"><h2>Fotografia del vot</h2><p class="q">Amb la fitxa d'hipòtesis actual (es recalcula quan la canvies al laboratori).</p><div id="live-foto">${fotoHTML(SC0, F0)}</div></div>
      <div class="card c7"><h2>Ple: on som vs 2023</h2><p class="q">Escenari de l'equip (esquerra) i ple sortint de 2023 (dreta).</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px"><div id="live-ple">${hemicycle(SC0.ple, m.ple, { w: 360, majority: m.majoria })}</div><div>${hemicycle(m.ple2023, m.ple, { w: 360, majority: m.majoria })}</div></div></div>
      <div class="card c12"><h2>Hipòtesis</h2><p class="q">Què és dada i què és supòsit, amb el valor actual de la fitxa.</p><div id="live-hyp">${hypHTML(F0)}</div></div>
      <div class="card c5"><h2>Regidors ${esc(cp)} · model només dades</h2><p class="q">Distribució en 5.000 simulacions del motor (sense hipòtesis de l'equip). Color ple: majoria.</p>
        <svg viewBox="0 0 ${dw} 172">${hist2}</svg><p class="note">Mediana ${mod.reg} regidors · ${pc(mod.pct)} (${pc(mod.p10)}–${pc(mod.p90)}) · majoria ${pc((mod.maj || 0) * 100, 0)} · primera força ${pc((mod.primera || 0) * 100, 0)}.</p></div>
      <div class="card c12"><h2>2023, 29N, model i equip</h2><p class="q">Punt blanc: municipals 2023. Rombe: generals del 29N. Barra: interval del 80% del model, amb el punt central. Número: regidors de l'escenari de l'equip.</p>${dot}</div>
      <div class="card c6"><h2>Com arriben les generals a les municipals</h2><p class="q">β local (punts del canvi a les generals que arriben a les municipals d'aquest municipi, amb error estàndard) comparat amb el β del conjunt de 12 municipis (línia vertical).</p>${beta}</div>
      <div class="card c6"><h2>Correlacions per secció (municipals 2023)</h2><p class="q">Transversal: generals vs municipals per secció. Persistència: municipal 2019 vs 2023. Longitudinal: canvis. I de Moran: el vot s'agrupa al territori (● significatiu). Error: error mitjà del motor en aquest municipi.</p>
        ${table(['Família', 'Transv.', 'Persist.', 'Longit.', 'Moran I', 'Error pp'], csRows)}</div>
      <div class="card c6"><h2>Backtest · ${esc(cp)}</h2><p class="q">Què hauria dit el motor (sense veure el resultat) i què va passar.</p>${bt}</div>
      <div class="card c6"><h2>Participació</h2><p class="q">Municipals i generals. Franja daurada: previsió de l'equip per al maig de 2027 (${m.participacio.min}–${m.participacio.max}%). Cercle: model T1 (${pc(m.participacio.model)}).</p>${part}</div>
      <div class="card c12"><h2>Sèrie municipal</h2><p class="q">Vot a les municipals per família, 1983–2023.</p>${hist}</div>
    </div>`;
  }
  function fotoHTML(sc, F) { const P = F.partit, f = F.foto || [];
    return `<div class="foto"><div><span>Terra</span><b>${esc(f[0] || '')}</b><small>regidors</small></div><div class="on"><span>On som</span><b>${esc(f[1] || '')}</b><small>regidors</small></div><div><span>Desitjable</span><b>${esc(f[2] || '')}</b><small>regidors</small></div></div>
      <div class="facts"><div class="fact"><b>${pc(sc.pct)}</b><span>vot ${esc(P)} · ≈${n0(sc.vots)} vots · ${sc.ple[P] || 0} regidors</span></div><div class="fact"><b>${sc.forquilla}</b><span>regidors (8 de cada 10 escenaris)</span></div>
      <div class="fact"><b>${sc.falten ? (sc.falten.central ? '≈' + n0(sc.falten.central) : 'Ja hi és') : '—'}</b><span>vots per al regidor ${F.objectiu === 'seguent' ? 'següent' : F.majoria}${sc.falten ? ` (${n0(sc.falten.baixa)}–${n0(sc.falten.alta)})` : ''}</span></div>
      <div class="fact"><b>${F.kpi === 'primera' ? sc.probPrimera : F.partitMajoria && F.partitMajoria !== P ? sc.probSegona : sc.probMajoria}%</b><span>${F.kpi === 'primera' ? 'escenaris com a primera força' : F.partitMajoria && F.partitMajoria !== P ? `escenaris com a segona força · ${F.partitMajoria} majoria ${sc.probMajoria}%` : 'escenaris amb majoria'}</span></div></div>`; }
  function hypHTML(F) { const val = (h) => { const c = h.control?.camp || HT[h.tipus].camp; const v = c.split('.').reduce((a, k) => a?.[k], h); return v == null ? '' : `${String(Math.round(v * 100) / 100).replace('.', ',')}${h.control?.unitat ? ' ' + h.control.unitat : ''}`; };
    const cnt = (t) => F.hipotesis.filter((h) => h.estat === t && h.actiu !== false).length;
    return `<div class="hsum">${Object.entries(TIPUS).map(([k, t]) => `<span class="tag ${k}">${cnt(k)} · ${t}</span>`).join('')}</div>
      <div class="hyps">${F.hipotesis.map((h) => `<div class="hyp" style="${h.actiu === false ? 'opacity:.45' : ''}"><div class="h"><span class="id">${esc(h.id)}</span><span class="n">${esc(h.nom)}${h.actiu === false ? ' (desactivada)' : ''}</span><b style="font:700 14px var(--mono)">${val(h)}</b><span class="tag ${h.estat}">${TIPUS[h.estat]}</span></div>${h.nota ? `<p>${esc(h.nota)}</p>` : ''}</div>`).join('')}</div>`; }
  function ORDH(h) { return ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'VOX', 'CUP', 'CS', 'LOC'].filter((f) => h[f] && Object.values(h[f]).some((v) => v > 3)); }
  function cmpChart(rows) {
    const w = 980, lab = 90, rh = 34, mx = Math.ceil(Math.max(...rows.flatMap((r) => [r.real || 0, r.g || 0, r.p90 || 0])) / 10) * 10, X = (v) => lab + (w - lab - 80) * v / mx;
    let o = ''; for (let t = 0; t <= mx; t += 10) o += `<line x1="${X(t)}" x2="${X(t)}" y1="0" y2="${rows.length * rh}" class="gr"/><text x="${X(t)}" y="${rows.length * rh + 14}" text-anchor="middle" class="ax">${t}%</text>`;
    rows.forEach((r, i) => { const y = i * rh + rh / 2; o += `<text x="0" y="${y + 4}" class="lbl">${nom(r.f)}</text>`;
      o += `<line x1="${X(r.p10)}" x2="${X(r.p90)}" y1="${y}" y2="${y}" stroke="${col(r.f)}" stroke-width="8" stroke-linecap="round" opacity=".45" data-tip="<b>${nom(r.f)} · model</b>: ${pc(r.mod)} (${pc(r.p10)}–${pc(r.p90)}) · ${r.reg} regidors"/>`;
      o += `<circle cx="${X(r.mod)}" cy="${y}" r="6" fill="${col(r.f)}" stroke="var(--panel)" stroke-width="2" data-tip="<b>${nom(r.f)} · model</b>: ${pc(r.mod)}"/>`;
      if (r.real != null) o += `<circle cx="${X(r.real)}" cy="${y}" r="4.5" fill="var(--ink)" data-tip="<b>${nom(r.f)} · municipals 2023</b>: ${pc(r.real)}"/>`;
      if (r.g != null) o += `<rect x="${X(r.g) - 5}" y="${y - 5}" width="10" height="10" transform="rotate(45 ${X(r.g)} ${y})" fill="none" stroke="var(--ink)" stroke-width="2" data-tip="<b>${nom(r.f)} · generals 29N</b>: ${pc(r.g)}"/>`;
      o += `<text x="${w - 10}" y="${y + 5}" text-anchor="end" style="font:700 16px var(--mono);fill:${r.eq ? 'var(--ink)' : 'var(--ink3)'}">${r.eq}</text>`; });
    return `<svg viewBox="0 0 ${w} ${rows.length * rh + 20}">${o}</svg>`;
  }
  function betaChart(rows) {
    const w = 560, lab = 80, rh = 30, X = (v) => lab + (w - lab - 20) * (v + 1) / 2.5;
    let o = ''; [-1, -0.5, 0, 0.5, 1, 1.5].forEach((t) => o += `<line x1="${X(t)}" x2="${X(t)}" y1="0" y2="${rows.length * rh}" class="${t === 0 ? 'base' : 'gr'}"/><text x="${X(t)}" y="${rows.length * rh + 14}" text-anchor="middle" class="ax">${n1(t)}</text>`);
    rows.forEach((r, i) => { const y = i * rh + rh / 2; o += `<text x="0" y="${y + 4}" class="lbl">${nom(r.f)}</text>`;
      o += `<line x1="${X(r.beta - r.se)}" x2="${X(r.beta + r.se)}" y1="${y}" y2="${y}" stroke="${col(r.f)}" stroke-width="3" opacity=".6"/>`;
      o += `<circle cx="${X(r.beta)}" cy="${y}" r="6" fill="${col(r.f)}" data-tip="<b>${nom(r.f)}</b> · β local ${n2(r.beta)} (±${n2(r.se)}, n=${r.n})<br>β conjunt: ${n2(r.g)}"/>`;
      if (r.g != null) o += `<line x1="${X(r.g)}" x2="${X(r.g)}" y1="${y - 10}" y2="${y + 10}" stroke="var(--ink)" stroke-width="2"/>`; });
    return `<svg viewBox="0 0 ${w} ${rows.length * rh + 20}">${o}</svg>`;
  }
  function wire(main) {
    const h = location.hash; if (h.startsWith('#m/')) { const mm = M.find((x) => x.slug === h.slice(3)); if (mm && FITXES[mm.slug]) { const F0 = FITXES[mm.slug]; wireLab(main, mm, F0, BASES[F0.mun], (sc, F) => { const L = (id) => main.querySelector(id); if (!L('#live-foto')) return; L('#live-foto').innerHTML = fotoHTML(sc, F); L('#live-ple').innerHTML = hemicycle(sc.ple, mm.ple, { w: 360, majority: mm.majoria }); L('#live-hyp').innerHTML = hypHTML(F); }); } }
    const sc = $('#scatter', main); if (!sc) return; let f = 'PSC', mu = '';
    const draw = () => sc.innerHTML = scatter(f, mu); draw();
    $('#sc-f').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#sc-f .on').classList.remove('on'); b.classList.add('on'); f = b.dataset.f; draw(); });
    $('#sc-m').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#sc-m .on').classList.remove('on'); b.classList.add('on'); mu = b.dataset.m; draw(); });
  }
}
