// Informe «Roses després del 29N» (client ERC - SOM Roses): còpia fidel de la presentació definitiva (la que es va imprimir en PDF).
// Les 25 diapositives són les originals. Les de la projecció (idea, pas a pas, estimació, fotografia del vot i conclusions)
// es mantenen idèntiques mentre les hipòtesis publicades siguin les validades; si l'equip les canvia des del panell INFERA,
// es tornen a dibuixar amb el motor únic (engine.js) i el mateix disseny.
import { escenari } from './engine.js';
import { imprimeix } from './pdf.js';
import DK from './informes/roses-deck.json';
const $ = (s, r = document) => r.querySelector(s);
const DIN = new Set(['idea', 'proj-metode', 'proj-equip', 'proj-foto', 'conclusions']);
const COL = { ERC: '#F85838', PSC: '#D7262E', JUN: '#14A39A', PP: '#1F63C6', VOX: '#5BA032', AC: '#6B4E9B', LLI: '#E0A100', GDP: '#9A7B5F', COM: '#8E3D9C' };
const NAME = { ERC: 'ERC-SOM', PSC: 'PSC', JUN: 'Junts', PP: 'PP', VOX: 'Vox', AC: 'Aliança', LLI: 'Lliures', GDP: 'Gent del Poble', COM: 'Comuns / Sumar' };
const n = (x, d = 0) => (+x).toLocaleString('ca-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const pc = (x, d = 1) => n(x, d) + '%';
const uns = (v) => (v == null ? '—' : n(Math.max(50, Math.round(v / 50) * 50)));
const t = (x, y, s, size = 24, fill = '#0B1830', anchor = 'start', weight = 400) => `<text x="${Math.round(x)}" y="${Math.round(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${s}</text>`;
const svg = (w, h, inner, label, maxh) => { const [dw, dh] = maxh && h > maxh ? [Math.round(w * maxh / h), maxh] : [w, h];
  return `<svg viewBox="0 0 ${w} ${h}" width="${dw}" height="${dh}" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif">${inner}</svg>`; };
const head = (e, h) => `<p class="eyebrow">${e}</p>\n<h2>${h}</h2>`;
const srcOf = (sid) => (DK.slides[sid].html.match(/<p class="foot-src">([\s\S]*?)<\/p>/) || [])[1] || '';
const foot = (src) => `<div class="foot"><p class="foot-src">${src}</p><img class="foot-logo" src="${DK.logo}" alt="SOM Roses" width="150" height="56"></div>`;
const sec = (sid, body, cls = '') => `<section id="${sid}"${cls ? ` class="${cls}"` : ''}>\n${body}\n</section>`;

export async function render(I, D, F0, B) {
  const SD = escenari({ ...F0, hipotesis: F0.hipotesis.map((h) => ({ ...h, actiu: !!h.terra })) }, B, { n: 5000 });
  draw(I, escenari(F0, B, { n: 5000 }), SD, null);
  try {
    const K = `infera-${I.slug}-pw`; const pw = sessionStorage.getItem(K) || localStorage.getItem(K); if (!pw) return;
    const r = await fetch('escenari.enc?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const E = await r.json(); const u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
    const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(E.salt), iterations: E.it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const J = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(E.iv) }, k, u(E.ct))));
    if (J.slug !== I.slug || !J.hipotesis) return; const y = scrollY;
    draw(I, escenari({ ...F0, hipotesis: J.hipotesis }, B, { n: 5000 }), SD, J); scrollTo(0, y);
  } catch (e) { console.warn('escenari publicat no disponible', e); }
}

// ---------------------------------------------------------------- diapositives de la projecció, amb el motor
function dinamiques(SC, SD) {
  const E = SC.ple.ERC || 0, k10 = Math.round(SC.probPrimera / 10), F = SC.falten || {}, coal = Object.fromEntries(SC.coalicions || []);
  const T = SD.ple.ERC || 0, cush = SC.coixi, Tm = (SC.turnout[0] + SC.turnout[1]) / 2, SRC = srcOf('proj-equip').split(';')[0];
  const out = {};
  out.idea = sec('idea', `<p class="eyebrow">La idea de l’informe</p>\n<h1 class="statement">Som primera força en ${k10} de cada 10 escenaris, però l’alcaldia no es guanya sola: depèn de mobilitzar uns ${uns(F.central)} vots més i de qui pugui sumar 11.</h1>`, 'accent');

  const P = SC.pas, last = P.length - 1; let o = ''; const bw = 160, gap = Math.min(23, (1640 - P.length * bw) / Math.max(1, P.length - 1)), by = 600;
  P.forEach((s, i) => { const x = i * (bw + gap), h = s.pct / 30 * 470;
    const c = i === last ? '#B23A1E' : /terra/i.test(s.label) ? '#0B1830' : i < 2 ? '#8C93A0' : '#F85838';
    o += `<rect x="${x}" y="${Math.round(by - h)}" width="${bw}" height="${Math.round(h)}" fill="${c}"/>` + t(x + bw / 2, by - h - 52, pc(s.pct), 30, '#0B1830', 'middle', 700) + t(x + bw / 2, by - h - 16, `${s.seats} reg.`, 24, '#5A6272', 'middle');
    let l1 = '', l2 = ''; for (const w of s.label.replace(/\s*\(= terra\)/, ' (terra)').split(' ')) { if ((l1 + ' ' + w).length <= 13 && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); }
    o += t(x + bw / 2, by + 36, l1, 24, '#0B1830', 'middle', 600) + t(x + bw / 2, by + 66, l2, 24, '#0B1830', 'middle', 600); });
  out['proj-metode'] = sec('proj-metode', head('4 · Projecció 2027', `Pas a pas: del ${pc(P[0].pct)} de 2023 al ${pc(P[last].pct)} de 2027`) +
    `\n<div class="chart">${svg(1640, 680, o, 'Esglaons del vot d’ERC-SOM de 2023 a l’estimació de 2027', 560)}</div>\n<p class="small">Gris i negre: dades (el negre és el terra). Taronja: hipòtesis de l’equip. Vermell fosc: on som.</p>` + foot(srcOf('proj-metode')));

  const ord = Object.keys(SC.ple).filter((f) => COL[f]).sort((a, b) => SC.ple[b] - SC.ple[a] || SC.shares[b] - SC.shares[a]);
  let dots = '', i = 0; ord.forEach((p) => { for (let j = 0; j < SC.ple[p]; j++) dots += `<circle cx="${40 + i++ * 74}" cy="40" r="32" fill="${COL[p]}"/>`; });
  const lx = Math.round(40 + 10.5 * 74 - 37);
  dots += `<line x1="${lx}" x2="${lx}" y1="0" y2="80" stroke="#0B1830" stroke-width="3" stroke-dasharray="6 6"/>` + t(40 + 10 * 74, 112, 'majoria: 11', 24, '#0B1830', 'middle', 600);
  const fq = SC.forquilles || {}, rows = ord.map((p) => `<tr${p === 'ERC' ? ' class="hl"' : ''}><td>${NAME[p]}</td><td class="num">${pc(SC.shares[p])}</td><td class="num">${SC.ple[p]}</td><td class="num">${(fq[p] || ['', '']).join('–')}</td></tr>`).join('');
  const C4 = (SC.coalicions || []).slice(0, 4).map(([k, v]) => `<tr${/^PSC \+ Junts \+ Lliures \+ PP$/.test(k) ? ' class="warn"' : ''}><td>${k}</td><td class="num">${v}%</td></tr>`).join('');
  const err = (DK.slides['proj-equip'].html.match(/Error mitjà amb ERC: <b>([^<]*)<\/b> \(([^)]*)\)/) || ['', '2,5 punts', '3,9 a Roses']);
  out['proj-equip'] = sec('proj-equip', head('4 · Estimació de l’equip', `ERC-SOM, ${E} regidors (${SC.forquilla} en 8 de cada 10 escenaris): primera força en ${k10} de cada 10 escenaris`) + `
<div class="ple">${svg(1580, 124, dots, 'Ple projectat de 21 regidors')}</div>
<div class="row three-col">
<table class="data compact"><tr><th>Partit</th><th class="num">Vot</th><th class="num">Reg.</th><th class="num">8 de 10</th></tr>${rows}</table>
<div class="col">
<h3>Qui pot sumar 11</h3>
<table class="data compact"><tr><th>Pacte</th><th class="num">Escenaris</th></tr>
${C4}
</table></div>
<div class="col box">
<h3>Marge d’error</h3>
<p class="body">Forquilla del model, 8 de cada 10 escenaris: <b>${SC.forquilla} regidors</b>.</p>
<p class="body">Error mitjà amb ERC: <b>${err[1]}</b> (${err[2]}).</p>
<p class="body">Només dades: <b>${pc(SD.shares.ERC)}, ${T} regidors</b>.</p>
</div></div>` + foot(srcOf('proj-equip')));

  const fmt = (v) => (v == null ? '—' : n(v)), per = (v) => (v == null ? '—' : n(v / 11));
  out['proj-foto'] = sec('proj-foto', head('4 · Fotografia del vot', `El ${E + 1}è regidor és a uns ${uns(F.central)} vots: ${per(F.central)} per secció censal`) + `
<div class="steps3">
<div class="st"><p class="st-l">El nostre terra</p><p class="huge">${T}</p><p class="body">regidors · ${pc(SD.shares.ERC)}</p><p class="small">Model només amb dades</p></div>
<div class="arrow">→</div>
<div class="st hl"><p class="st-l">On som</p><p class="huge">${E}</p><p class="body">regidors · ${pc(SC.pct)} · ${n(SC.vots)} vots</p><p class="small">Estimació de l’equip. Coixí: ${fmt(cush)} vots</p></div>
<div class="arrow">→</div>
<div class="st goal"><p class="st-l">El desitjable</p><p class="huge">${E + 1}</p><p class="body">regidors</p><p class="small">Falten ${fmt(F.central)} vots amb un ${n(Tm)}% de participació</p></div>
</div>
<table class="data compact wide"><tr><th>Participació</th><th class="num">${n(SC.turnout[0])}%</th><th class="num">${n(Tm)}%</th><th class="num">${n(SC.turnout[1])}%</th></tr>
<tr><td>Vots que falten per al ${E + 1}è regidor</td><td class="num">${fmt(F.baixa)}</td><td class="num">${fmt(F.central)}</td><td class="num">${fmt(F.alta)}</td></tr>
<tr><td>Per secció censal (11)</td><td class="num">${per(F.baixa)}</td><td class="num">${per(F.central)}</td><td class="num">${per(F.alta)}</td></tr></table>` + foot(srcOf('proj-foto')));

  const dr = ['PP', 'VOX', 'AC'], drp = dr.reduce((a, f) => a + (SC.shares[f] || 0), 0), drr = dr.reduce((a, f) => a + (SC.ple[f] || 0), 0);
  const alt = coal['PSC + Junts + Lliures + PP'], emp = (SD.ple.PSC || 0) === T ? ' i empatem amb el PSC' : '';
  const conc = [`ERC-SOM parteix com a primera força: és el resultat de 2023 i ho continua sent en ${k10} de cada 10 escenaris.`,
    `Només amb dades (el terra) som ${T} regidors${emp}: les hipòtesis de l’equip són les que ens porten a ${E}.`,
    `L’alcaldia es juga en les majories: PSC, Junts, Lliures i PP poden sumar 11 en el ${alt ?? '—'}% dels escenaris.`,
    `La dreta creix: PP, Vox i Aliança poden passar d’un 17% a un ${n(drp)}% i tenir ${drr} regidors.`,
    'Ens beneficia que voti més gent: cada punt de participació ens dona vots.',
    `El ${E + 1}è regidor és a uns ${uns(F.central)} vots: és a l’abast amb feina secció per secció.`];
  out.conclusions = sec('conclusions', head('5 · Conclusions', 'Sis idees') + '<ol class="six">' + conc.map((x) => `<li>${x}</li>`).join('') + '</ol>', 'soft');
  return out;
}

// ---------------------------------------------------------------- pàgina
function draw(I, SC, SD, PUB) {
  const oficial = SC.oficial === 'onsom', DYN = oficial ? {} : dinamiques(SC, SD);
  const html = (sid) => DYN[sid] || DK.slides[sid].html;
  const secOf = Object.fromEntries(Object.values(DK.sections).map((s) => [s.start, s.description]));
  const nav = Object.values(DK.sections).map((s) => `<a href="#s-${s.start}">${s.description}</a>`).join('');
  document.head.querySelector('#deckcss') || document.head.insertAdjacentHTML('beforeend', `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600..800&family=Inter:wght@400;600;700&display=swap"><style id="deckcss">${DK.css}
/* taules com les va pintar el visor de diapositives al PDF: quadrícula fina i capçalera ombrejada */
section table.data th,section table.data td,section table.mini th,section table.mini td{border:2px solid #DCD5CC}
section table.data th,section table.mini th{background:#ECE7E0;text-transform:none;letter-spacing:0;font-weight:400;color:#5A6272}
section table.data tr.hl td,section table.data tr.warn td{font-weight:400}
html,body{margin:0;background:#E9E2D8;color:#0B1830;font-family:Inter,Arial,sans-serif}
.bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:18px;padding:10px 22px;background:#0B1830;color:#FBF7F2;font-size:13px;overflow-x:auto;white-space:nowrap}
.bar b{font:800 15px 'Inter Tight',Arial;letter-spacing:.02em}.bar b span{color:#F85838}.bar nav{display:flex;gap:14px}.bar a{color:#EBD3BC;text-decoration:none}.bar a:hover{color:#fff}
.bar .sp{flex:1}.bar button{font:600 13px Inter,Arial;background:#F85838;color:#0B1830;border:0;padding:7px 12px;cursor:pointer}
.estat{max-width:1280px;margin:16px auto 0;padding:10px 14px;font-size:13px;line-height:1.45;background:#FBF7F2;border-left:4px solid #F85838}
.deck{max-width:1280px;margin:18px auto 60px;padding:0 16px;display:flex;flex-direction:column;gap:18px}
.sl{position:relative;width:100%;height:calc(1080px * var(--k,0.6));overflow:hidden;box-shadow:0 2px 14px rgba(11,24,48,.14);scroll-margin-top:60px}
.sl>section{position:absolute;left:0;top:0;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden;transform:scale(var(--k,0.6));transform-origin:0 0}
.pres .bar,.pres .estat{display:none}.pres{background:#000}.pres .deck{max-width:none;margin:0;padding:0;gap:0}.pres .sl{display:none;box-shadow:none}.pres .sl.on{display:block;margin:auto}
@media print{.bar,.estat{display:none}.deck{max-width:none;margin:0;padding:0;gap:0}.sl{break-after:page;box-shadow:none}}
</style>`);
  const quan = PUB?.publicat ? new Date(PUB.publicat).toLocaleDateString('ca-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  document.body.innerHTML = `<div class="bar"><b>Roses <span>després del 29N</span></b><nav>${nav}</nav><span class="sp"></span><button id="pdf" style="margin-right:6px">Descarregar PDF ↓</button><button id="pres">Presentar ▸</button></div>
  ${oficial ? '' : `<div class="estat"><b>Projecció actualitzada${quan ? ` el ${quan}` : ''}.</b> L’equip ha revisat les hipòtesis després de l’informe del 7 de desembre: les diapositives de la projecció (idea, pas a pas, estimació, fotografia del vot i conclusions) mostren les xifres noves. La resta de l’informe no canvia.</div>`}
  <div class="deck">${DK.order.map((sid) => `<div class="sl" id="s-${sid}" title="${secOf[sid] || ''}">${html(sid)}</div>`).join('')}</div>`;
  const fit = () => { const pres = document.body.classList.contains('pres'); const w = pres ? Math.min(innerWidth, innerHeight * 16 / 9) : $('.sl').clientWidth; document.documentElement.style.setProperty('--k', w / 1920);
    if (pres) document.querySelectorAll('.sl').forEach((s) => (s.style.width = w + 'px')); else document.querySelectorAll('.sl').forEach((s) => (s.style.width = '')); };
  fit(); onresize = fit;
  $('#pdf').onclick = async (e) => { const b = e.currentTarget, t0 = b.textContent; b.disabled = true; b.textContent = 'Preparant el PDF…';
    try { await imprimeix({ titol: 'Roses després del 29N', fonts: ['https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600..800&family=Inter:wght@400;600;700&display=swap'],
      css: $('#deckcss').textContent + '\nhtml,body{background:#fff}', cos: [...document.querySelectorAll('.sl>section')].map((x) => x.outerHTML).join('\n') }); }
    catch (x) { console.error(x); alert("No s'ha pogut preparar el PDF."); } finally { b.disabled = false; b.textContent = t0; } };
  // mode presentació: pantalla completa, fletxes o clic per avançar, Esc per sortir
  const S = [...document.querySelectorAll('.sl')]; let cur = 0;
  const show = (i) => { cur = Math.max(0, Math.min(S.length - 1, i)); S.forEach((s, j) => s.classList.toggle('on', j === cur)); };
  const exit = () => { document.body.classList.remove('pres'); fit(); S[cur].scrollIntoView(); };
  $('#pres').onclick = async () => { cur = Math.max(0, S.findIndex((s) => s.getBoundingClientRect().bottom > 80)); document.body.classList.add('pres'); show(cur); try { await document.documentElement.requestFullscreen(); } catch {} fit(); };
  onkeydown = (e) => { if (!document.body.classList.contains('pres')) return; if (['ArrowRight', 'ArrowDown', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); show(cur + 1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); show(cur - 1); } else if (e.key === 'Escape') exit(); };
  document.onfullscreenchange = () => { if (!document.fullscreenElement && document.body.classList.contains('pres')) exit(); else fit(); };
  $('.deck').onclick = (e) => { if (document.body.classList.contains('pres')) show(cur + (e.clientX > innerWidth / 3 ? 1 : -1)); };
}
