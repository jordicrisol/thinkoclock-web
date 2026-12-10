// Peces comunes d'INFERA: format, colors de partit, tooltip i gràfics SVG sense dependències.
export const COL = { PSC: '#E3242B', ERC: '#F2B200', JUN: '#1FB5A8', COM: '#8E44AD', PP: '#2F7FD3', VOX: '#5DB531', CUP: '#E6D34A',
  CS: '#EE7A2B', AC: '#6C8EBF', ALH: '#A3A9B3', LOC: '#7C8591', ALT: '#7C8591', REST: '#7C8591',
  IMP: '#A3346F', ARA: '#A3346F', GBE: '#B8A200', FNC: '#7D3B2A' };
export const NOM = { PSC: 'PSC', ERC: 'ERC', JUN: 'Junts', COM: 'Comuns', PP: 'PP', VOX: 'Vox', CUP: 'CUP', CS: 'Cs', AC: 'Aliança', ALH: 'Alhora',
  LOC: 'Llistes locals', ALT: 'Altres i blanc', REST: 'Altres', IMP: 'Impulsem', ARA: 'Ara Reus', GBE: 'Guanyem', FNC: 'FNC' };
export const ORD = ['PSC', 'ERC', 'COM', 'JUN', 'CUP', 'PP', 'CS', 'VOX', 'AC', 'ALH', 'LOC', 'ALT'];
export const col = (f) => COL[f] || '#7C8591';
export const nom = (f) => NOM[f] || (String(f).startsWith('_o') ? 'Llista local' : f === 'PRI' ? 'Primàries' : f);
const nf = (d) => new Intl.NumberFormat('ca-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
export const n0 = (x) => x == null ? '—' : nf(0).format(x);
export const n1 = (x) => x == null ? '—' : nf(1).format(x);
export const n2 = (x) => x == null ? '—' : nf(2).format(x);
export const pc = (x, d = 1) => x == null ? '—' : nf(d).format(x) + '%';
export const sg = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(d).format(Math.abs(x));
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- tooltip ----------
let tip;
export function initTip() {
  tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
  const show = (e) => { const t = e.target.closest('[data-tip]'); if (!t) { tip.style.opacity = 0; return; }
    tip.innerHTML = t.getAttribute('data-tip'); tip.style.opacity = 1;
    const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 14, y = e.clientY + 14;
    if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y + h > innerHeight - 8) y = e.clientY - h - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; };
  document.addEventListener('mousemove', show); document.addEventListener('mouseleave', () => tip.style.opacity = 0);
  document.addEventListener('touchstart', (e) => show(e.touches[0] ? Object.assign({}, e.touches[0], { target: e.target }) : e), { passive: true });
}
const T = (s) => ` data-tip="${esc(s)}"`;

// ---------- barres horitzontals ----------
// rows: [{k, label, v, color, ref, txt, tip}]
export function hbars(rows, { w = 560, max, rowH = 30, lab = 120, fmt = (v) => pc(v), refLabel } = {}) {
  const mx = max ?? Math.max(...rows.map((r) => Math.max(r.v, r.ref ?? 0))) * 1.08;
  const bw = w - lab - 70; let o = '';
  rows.forEach((r, i) => {
    const y = i * rowH, len = Math.max(0, bw * r.v / mx);
    o += `<text x="0" y="${y + rowH / 2 + 4}" class="lbl">${esc(r.label)}</text>`;
    o += `<rect x="${lab}" y="${y + 6}" width="${len}" height="${rowH - 12}" rx="3" fill="${r.color}"${T(r.tip || `<b>${esc(r.label)}</b> · ${fmt(r.v)}`)}/>`;
    if (r.ref != null) { const rx = lab + bw * r.ref / mx; o += `<line x1="${rx}" x2="${rx}" y1="${y + 3}" y2="${y + rowH - 3}" stroke="var(--ink)" stroke-width="2"${T(`${esc(refLabel || 'Referència')}: ${fmt(r.ref)}`)}/>`; }
    o += `<text x="${lab + len + 8}" y="${y + rowH / 2 + 4}" class="lbl">${r.txt ?? fmt(r.v)}</text>`;
  });
  return `<svg viewBox="0 -2 ${w} ${rows.length * rowH + 4}" role="img">${o}</svg>`;
}

// barres divergents (saldos)
export function divbars(rows, { w = 560, rowH = 30, lab = 120, fmt = (v) => sg(v, 0) } = {}) {
  const mx = Math.max(...rows.map((r) => Math.abs(r.v))); const neg = Math.min(0, ...rows.map((r) => r.v));
  const bw = w - lab - 70; const z = lab + bw * (-neg) / (mx + -neg) ; const sc = (bw) / (mx + -neg);
  let o = `<line x1="${z}" x2="${z}" y1="0" y2="${rows.length * rowH}" class="base"/>`;
  rows.forEach((r, i) => { const y = i * rowH, len = Math.abs(r.v) * sc, x = r.v >= 0 ? z : z - len;
    o += `<text x="0" y="${y + rowH / 2 + 4}" class="lbl">${esc(r.label)}</text>`;
    o += `<rect x="${x}" y="${y + 6}" width="${len}" height="${rowH - 12}" rx="3" fill="${r.color}"${T(`<b>${esc(r.label)}</b> · ${fmt(r.v)} vots`)}/>`;
    o += `<text x="${r.v >= 0 ? z + len + 8 : z + 8}" y="${y + rowH / 2 + 4}" class="lbl">${fmt(r.v)}</text>`; });
  return `<svg viewBox="0 -2 ${w} ${rows.length * rowH + 4}" role="img">${o}</svg>`;
}

// ---------- línies ----------
// series: [{k,label,color,pts:[[x,y]], dash, dots, end}]
export function lines(series, { w = 620, h = 260, ymin = 0, ymax, xmin, xmax, yfmt = (v) => v + '%', xt, yt, band, marks = [] } = {}) {
  const all = series.flatMap((s) => s.pts); const L = 40, R = 90, Tm = 12, B = 26;
  xmin ??= Math.min(...all.map((p) => p[0])); xmax ??= Math.max(...all.map((p) => p[0]));
  ymax ??= Math.ceil(Math.max(...all.map((p) => p[1])) / 10) * 10;
  const X = (x) => L + (w - L - R) * (x - xmin) / ((xmax - xmin) || 1), Y = (y) => Tm + (h - Tm - B) * (1 - (y - ymin) / (ymax - ymin));
  let o = '';
  (yt || [0, 1, 2, 3, 4].map((i) => ymin + (ymax - ymin) * i / 4)).forEach((t) => o += `<line x1="${L}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}" class="gr"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="ax">${yfmt(Math.round(t))}</text>`);
  (xt || []).forEach((x) => o += `<text x="${X(x)}" y="${h - 6}" text-anchor="middle" class="ax">${Math.floor(x)}</text>`);
  if (band) o += `<rect x="${X(band.x0)}" y="${Y(band.y1)}" width="${Math.max(6, X(band.x1) - X(band.x0))}" height="${Y(band.y0) - Y(band.y1)}" rx="4" fill="${band.color}" opacity=".28"${T(band.tip)}/>`;
  const ends = [];
  series.forEach((s) => {
    const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
    o += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" ${s.dash ? 'stroke-dasharray="5 5"' : ''} stroke-linejoin="round"/>`;
    if (s.dots !== false) s.pts.forEach((p) => o += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" fill="${s.color}" stroke="var(--panel)" stroke-width="2"${T(`<b>${esc(s.label)}</b> · ${Math.floor(p[0])}: ${yfmt(p[1])}`)}/>`);
    const l = s.pts[s.pts.length - 1]; if (s.end !== false) ends.push({ y: Y(l[1]), x: X(l[0]), s });
  });
  ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  ends.forEach((e) => o += `<text x="${e.x + 10}" y="${e.y + 4}" class="lbl">${esc(e.s.label)}</text>`);
  marks.forEach((m) => o += `<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="7" fill="none" stroke="${m.color}" stroke-width="2.5"${T(m.tip)}/>` + (m.label ? `<text x="${X(m.x) + 12}" y="${Y(m.y) + 4}" class="lbl">${esc(m.label)}</text>` : ''));
  return `<svg viewBox="0 0 ${w} ${h}" role="img">${o}</svg>`;
}

// ---------- hemicicle ----------
export function hemicycle(seats, total, { w = 520, majority, ghost = 0, labels = true } = {}) {
  const rows = total <= 21 ? 3 : total <= 33 ? 4 : 5, R = w / 2 - 26, r0 = R * 0.36, top = 26; const pts = [];
  const rads = Array.from({ length: rows }, (_, i) => r0 + (R - r0) * (i / (rows - 1)));
  const sum = rads.reduce((a, b) => a + b, 0); let left = total;
  const per = rads.map((r, i) => { const n = i === rows - 1 ? left : Math.round(total * r / sum); left -= n; return n; });
  rads.forEach((r, i) => { for (let j = 0; j < per[i]; j++) { const a = Math.PI * (1 - (per[i] === 1 ? .5 : j / (per[i] - 1))); pts.push({ a, x: w / 2 + r * Math.cos(a), y: R + top - r * Math.sin(a) }); } });
  pts.sort((p, q) => q.a - p.a);
  const order = ORD.filter((f) => seats[f]).concat(Object.keys(seats).filter((f) => !ORD.includes(f) && seats[f]));
  const seq = order.flatMap((f) => Array(seats[f]).fill(f));
  const dr = Math.min((R - r0) / (rows - 1) * 0.42, Math.PI * r0 / Math.max(1, per[0] - 1) * 0.42, 24);
  let o = '';
  pts.forEach((p, i) => { const f = seq[i];
    if (ghost && i === ghost - 1) o += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${dr + 5}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"${T('Regidor de la majoria')}/>`;
    if (f) o += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${dr}" fill="${col(f)}"${T(`<b>${nom(f)}</b> · ${seats[f]} regidors`)}/>`;
    else o += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${dr - 1.5}" fill="none" stroke="var(--ink3)" stroke-width="2" stroke-dasharray="3 3"${T('Regidor de la majoria')}/>`; });
  if (majority) o += `<text x="${w / 2}" y="${R + top - 6}" text-anchor="middle" style="font:700 30px var(--mono);fill:var(--ink)">${seq.length}</text><text x="${w / 2}" y="${R + top + 12}" text-anchor="middle" class="ax">majoria: ${majority}</text>`;
  return `<svg viewBox="0 0 ${w} ${R + top + 30}" role="img">${o}</svg>` + (labels ? `<div class="legend" style="justify-content:center;margin-top:8px">${order.map((f) => `<span><i style="background:${col(f)}"></i>${nom(f)} <b>${seats[f]}</b></span>`).join('')}</div>` : '');
}

// ---------- mapa per seccions ----------
// feats: [{s, g:geojson}], value(s) -> {fill, tip}
export function choropleth(feats, value, { w = 560, h = 470, skip = 0 } = {}) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const each = (g, fn) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach((poly) => poly.forEach((ring) => ring.forEach(fn)));
  const bb = (g) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; each(g, ([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }); return (b - a) * (d - c); };
  const big = new Set(skip ? [...feats].sort((p, q) => bb(q.g) - bb(p.g)).slice(0, skip).map((f) => f.s) : []);
  feats.filter((f) => !big.has(f.s)).forEach((f) => each(f.g, ([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), sx = (x1 - x0) * k, sy = y1 - y0, s = Math.min((w - 8) / sx, (h - 8) / sy);
  const ox = (w - sx * s) / 2, oy = (h - sy * s) / 2;
  const P = ([x, y]) => (ox + (x - x0) * k * s).toFixed(1) + ',' + (oy + (y1 - y) * s).toFixed(1);
  let o = '';
  feats.forEach((f) => { const v = value(f.s); if (!v) return;
    const d = (f.g.type === 'Polygon' ? [f.g.coordinates] : f.g.coordinates).map((poly) => poly.map((ring) => 'M' + ring.map(P).join('L') + 'Z').join('')).join('');
    o += `<path data-s="${f.s}" d="${d}" fill="${v.fill}" stroke="var(--panel)" stroke-width="1.2" stroke-linejoin="round"${T(v.tip)}/>`; });
  return `<svg viewBox="0 0 ${w} ${h}" role="img" class="map" style="overflow:hidden">${o}</svg>`;
}
// escala seqüencial d'un sol to: barreja el color amb el fons
let BG = [38, 40, 44]; export const setRampBg = (rgb) => { BG = rgb; };
export function ramp(hex, t) { const c = (i) => parseInt(hex.slice(i, i + 2), 16); const bg = BG;
  const m = (a, b) => Math.round(b + (a - b) * (0.12 + 0.88 * Math.max(0, Math.min(1, t))));
  return `rgb(${m(c(1), bg[0])},${m(c(3), bg[1])},${m(c(5), bg[2])})`; }
export function legendSteps(hex, labels) { return `<div class="legend">${labels.map((l, i) => `<span><i style="background:${ramp(hex, (i + .5) / labels.length)}"></i>${esc(l)}</span>`).join('')}</div>`; }

// taula
export function table(head, rows) { return `<table class="t"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
