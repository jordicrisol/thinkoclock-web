// INFERA · PDF de l'informe definitiu, generat al navegador amb les dades publicades.
// Fa servir la presentació definitiva del municipi (infera/<slug>/pdf.enc, xifrada amb la contrasenya del client) i, si l'escenari
// publicat ja no és el validat, n'actualitza les xifres de la projecció amb el motor. Imprimeix des d'un iframe a 1920×1080 per pàgina:
// al diàleg d'impressió, «Desa com a PDF».
import { escenari } from './engine.js';
const n = (x, d = 0) => (+x).toLocaleString('ca-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const pc = (x, d = 1) => n(x, d) + '%';
const sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + n(Math.abs(x), 1);
const r5 = (x) => Math.round(x / 5) * 5, r10 = (x) => Math.round(x / 10) * 10;
const SEAT = { PSC: 'var(--psc)', ERC: 'var(--erc)', PP: 'var(--pp)', VOX: 'var(--vox)', COM: 'var(--com)', JUN: 'var(--jun)', AC: '#3D5A80', ALH: '#A3A9B3' };
const NOM = { PSC: 'PSC', ERC: 'ERC', PP: 'PP', VOX: 'Vox', COM: 'Comuns', JUN: 'Junts', AC: 'Aliança', ALH: 'Alhora' };

async function carrega(slug) {
  const K = `infera-${slug}-pw`; let pw = null; try { pw = sessionStorage.getItem(K) || localStorage.getItem(K); } catch {}
  if (!pw) { const r = await fetch('pdf.json', { cache: 'no-store' }); if (r.ok) return r.json(); throw new Error('Sense contrasenya'); } // DEV
  const E = await (await fetch('pdf.enc?t=' + Date.now(), { cache: 'no-store' })).json(); const u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(E.salt), iterations: E.it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(E.iv) }, k, u(E.ct))));
}

// Xifres de la projecció a les diapositives de Viladecans (mateix disseny, valors del motor)
function actualitza(doc, { SC, SD, SDP, F, foto }) {
  const $ = (s) => doc.querySelector(s), $$ = (s) => [...doc.querySelectorAll(s)];
  const P = F.partit, psc = SC.ple[P] || 0, MAJ = F.majoria, FA = SC.falten || {}, T0 = n(SC.turnout[0]), T1 = n(SC.turnout[1]), TR = `${T0}–${T1}%`, TM = (SC.turnout[0] + SC.turnout[1]) / 2;
  const txt = (root, a, b) => { const w = doc.createTreeWalker(root, 4); let x; while ((x = w.nextNode())) if (x.nodeValue.includes(a)) x.nodeValue = x.nodeValue.split(a).join(b); };
  ['#serie', '#proj-metode', '#proj-participacio', '#proj-equip', '#proj-foto', '#metode'].forEach((s) => $(s) && txt($(s), '49–53%', TR));
  const titol = psc >= MAJ ? `${psc} regidors: majoria absoluta` : `${psc} regidors, a ${MAJ - psc === 1 ? 'un' : MAJ - psc} de la majoria`;
  // sèrie: el punt de 2027
  const sv = $('#serie'); if (sv) { const y = 232 - (SC.pct - 38) * 16.19, c = [...sv.querySelectorAll('circle')].pop(), l = [...sv.querySelectorAll('line')].pop();
    c.setAttribute('cy', y.toFixed(0)); l.setAttribute('y2', y.toFixed(0));
    const lab = [...sv.querySelectorAll('p')].find((p) => p.textContent.startsWith('2027')); if (lab) { lab.textContent = `2027 ≈ ${n(SC.pct)}%`; lab.style.top = Math.round(y - 56) + 'px'; }
    txt(sv, '(40,5%)', `(${pc(SC.pct)})`); txt(sv, 'el 35,8%', `el ${pc(SD.pct)}`); }
  // pas a pas
  const pm = $('#proj-metode'); if (pm) { pm.querySelector('h2').textContent = `Del ${pc(SC.pas[0].pct)} de 2023 al ${pc(SC.pct)}: pas a pas`;
    const lad = pm.querySelector('.ladder'), last = SC.pas.length - 1;
    lad.innerHTML = SC.pas.map((x, i) => `<div class="lrow" style="--i:${i}"><p class="ll"><b>${i === last && /participaci/i.test(x.label) && !x.label.includes('%') ? `${x.label} (${TR})` : x.label}</b>${x.txt || ''}</p><div class="lt"><div class="lf ${i === 0 ? 'base' : i === last ? 'end' : ''}" style="width:${(x.pct * 2).toFixed(1)}%"></div></div><p class="lv">${pc(x.pct)}${x.d == null ? '' : `<small>${sg(x.d)}</small>`}</p></div>`).join('');
    pm.querySelector('.band h3').textContent = `${psc} regidors`;
    pm.querySelector('.band p').innerHTML = `Després ho repetim <b>5.000 vegades</b> amb els errors reals que el mètode ha comès en el passat: en 8 de cada 10 casos surten <b>entre ${SC.forquilla.replace('–', ' i ')} regidors</b>, i la majoria absoluta en un <b>${SC.probMajoria}%</b>.`;
    txt(pm, 'el model dona 11 regidors', `el model dona ${SDP.ple[P] || 0} regidors`); }
  // participació
  const pp = $('#proj-participacio'); if (pp) { const y = (v) => 387 - (v - 50) * 8.67, rc = pp.querySelector('rect');
    rc.setAttribute('y', y(SC.turnout[1]).toFixed(0)); rc.setAttribute('height', (y(SC.turnout[0]) - y(SC.turnout[1])).toFixed(0)); [...pp.querySelectorAll('circle')].pop().setAttribute('cy', y(TM).toFixed(0)); }
  // ple
  const pe = $('#proj-equip'); if (pe) { pe.querySelector('h2').textContent = titol;
    const altres = Object.keys(SC.ple).filter((f) => f !== P).sort((a, b) => ['ERC', 'PP', 'VOX', 'COM', 'JUN', 'AC', 'ALH'].indexOf(a) - ['ERC', 'PP', 'VOX', 'COM', 'JUN', 'AC', 'ALH'].indexOf(b));
    const seat = (c) => `<div class="seat" style="background:${c}"></div>`, buit = '<div class="seat" style="background:var(--bg);border:5px solid #E30613;box-sizing:border-box"></div>';
    const rows = pe.querySelectorAll('.seatrow');
    rows[0].innerHTML = Array.from({ length: psc }, () => seat(SEAT[P])).join('') + (psc < MAJ ? Array.from({ length: MAJ - psc }, () => buit).join('') : '');
    rows[1].innerHTML = altres.flatMap((f) => Array.from({ length: SC.ple[f] }, () => seat(SEAT[f] || '#999'))).join('');
    rows.forEach((r) => { const k = r.children.length; if (k > 13) { const z = Math.floor((900 - 8 * (k - 1)) / k); r.style.gap = '8px'; [...r.children].forEach((c) => { c.style.width = c.style.height = z + 'px'; c.style.borderRadius = z / 2 + 'px'; }); } });
    const dreta = ['PP', 'VOX', 'AC'].reduce((a, f) => a + (SC.ple[f] || 0), 0);
    pe.querySelector('.note').innerHTML = `${[P, ...altres].map((f) => `${NOM[f] || f} ${SC.ple[f]}`).join(' · ')}. ${psc < MAJ ? `El cercle buit és el <b>regidor ${MAJ}</b>, el de la majoria. ` : ''}La dreta passa de 6 a <b>${dreta} regidors</b>.`;
    pe.querySelector('.band p').innerHTML = `<b>Què hi afegeix l’equip:</b> ${SC.afegeix}.`;
    const marge = [...pe.querySelectorAll('.note')].pop(); if (SC.interval) marge.innerHTML = marge.innerHTML.replace(/entre el [\d,]+% i el [\d,]+%/, `entre el ${pc(SC.interval[0])} i el ${pc(SC.interval[1])}`);
    const ks = pe.querySelectorAll('.k');
    ks[0].querySelector('.n').textContent = pc(SC.pct); ks[0].querySelector('.l').textContent = `del vot estimat per al PSC: uns ${n(SC.vots)} vots amb una participació del ${n(TM)}%`;
    ks[1].querySelector('.n').textContent = SC.forquilla;
    ks[2].querySelector('.n').textContent = SC.probMajoria + '%';
    ks[2].querySelector('.l').textContent = `dels escenaris arriben a la majoria absoluta: ${SC.probMajoria < 30 ? 'encara és lluny' : SC.probMajoria < 60 ? 'és a tocar, però no està guanyada' : "és l'escenari més probable, però no està guanyada"}`; }
  // fotografia del vot
  const pf = $('#proj-foto'); if (pf) { const st = pf.querySelectorAll('.stair');
    st[0].querySelector('.sn').textContent = foto[0]; st[0].querySelector('p:last-child').innerHTML = `El que dona el model només amb dades: <b>${SD.ple[P] || 0} regidors</b> (${pc(SD.pct)}), o <b>${SDP.ple[P] || 0}</b> (${pc(SDP.pct)}) amb la participació de l’equip.`;
    st[1].querySelector('.sn').textContent = foto[1]; st[1].querySelector('p:last-child').innerHTML = `Amb una participació del <b>${TR}</b>, el PSC treu al voltant del <b>${pc(SC.pct)}</b> i <b>${psc} regidors</b> (entre ${SC.forquilla.replace('–', ' i ')} en 8 de cada 10 escenaris).`;
    st[2].querySelector('.sn').textContent = foto[2];
    const ps = st[2].querySelectorAll('p');
    if (FA.central) { ps[2].textContent = `≈ ${n(r5(FA.central))} vots`; ps[3].textContent = `Entre ${FA.baixa ? n(r10(FA.baixa)) : '0'} (participació del ${T0}%) i ${FA.alta ? n(r10(FA.alta)) : '0'} (del ${T1}%). Uns ${n(FA.central / 47)} vots per cadascuna de les 47 seccions censals.`; }
    else { ps[1].textContent = 'Amb aquest escenari'; ps[2].textContent = 'ja hi som'; ps[3].textContent = ''; }
    if (psc >= MAJ) st[2].querySelector('h3').textContent = 'El desitjable: mantenir la majoria'; }
  // conclusions i annex
  const cc = $('#conclusions'); if (cc) txt(cc, '12 regidors i la majoria a uns 415 vots', FA.central ? `${psc} regidors i la majoria a uns ${n(r5(FA.central))} vots` : `${psc} regidors i la majoria absoluta`);
  const mt = $('#metode'); if (mt) txt(mt, 'el model dona 11 regidors (8–14)', `el model dona ${SDP.ple[P] || 0} regidors (${SDP.forquilla})`);
}

// Imprimeix una presentació (diapositives de 1920×1080) des d'un iframe: al diàleg, «Desa com a PDF»
export async function imprimeix(K, despres) {
  const html = `<!DOCTYPE html><html lang="ca"><head><meta charset="utf-8"><title>${K.titol}</title>${(K.fonts || []).map((h) => `<link rel="stylesheet" href="${h}">`).join('')}
<style>/* valors per defecte del visor de diapositives */
h1,h2,h3,p,ul,ol{margin:0}h1{font-size:96px;font-weight:600}h2{font-size:64px;font-weight:600}h3{font-size:44px;font-weight:600}body{font-size:32px}
${K.css}
@page{size:${K.w || 1920}px ${K.h || 1080}px;margin:0}html,body{margin:0;padding:0;background:#fff}
section{width:${K.w || 1920}px;height:${K.h || 1080}px;position:relative;overflow:hidden;break-after:page;page-break-after:always;box-sizing:border-box}
section:last-child{break-after:auto;page-break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.lrow,.k,.ci,.stair{opacity:1!important;transform:none!important;animation:none!important}${K.extraCss || ''}</style></head><body>${K.cos || K.order.map((s) => K.slides[s]).join('\n')}</body></html>`;
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = `position:fixed;left:-30000px;top:0;width:${K.w || 1920}px;height:${K.h || 1080}px;border:0;visibility:hidden`;
  document.body.appendChild(fr); const d = fr.contentDocument; d.open(); d.write(html); d.close();
  await new Promise((ok) => (fr.contentWindow.document.readyState === 'complete' ? ok() : fr.onload = ok));
  if (despres) await despres(d);
  try { await Promise.race([d.fonts.ready, new Promise((ok) => setTimeout(ok, 4000))]); } catch {}
  await Promise.all([...d.images].map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = im.onerror = ok; }))));
  if (K.ajusta) K.ajusta(d);
  const t0 = document.title; document.title = K.titol.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
  fr.contentWindow.focus(); fr.contentWindow.print();
  setTimeout(() => { document.title = t0; fr.remove(); }, 60000);
  return d;
}

// PDF de l'informe en línia tal com és (municipis sense presentació definitiva, o escenari canviat sense actualització):
// portada, idea i cada diapositiva a una pàgina de 1600×900, reduïda si cal perquè hi càpiga.
export async function pdfWeb(titol) {
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n'), fonts = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href);
  const rootStyle = document.documentElement.getAttribute('style') || '';
  const blocs = [document.querySelector('header.cover'), document.querySelector('section.idea'), ...document.querySelectorAll('.slide'), document.querySelector('footer.end')].filter(Boolean);
  const cos = blocs.map((b) => { const full = b.matches('header.cover, section.idea, footer.end'); const c = b.cloneNode(true);
    c.querySelectorAll('.st').forEach((st) => { st.classList.add('in'); const i = st.querySelector('i[data-w]'); if (i) i.style.width = Math.min(100, i.dataset.w) + '%'; });
    c.querySelectorAll('.tabs, .detail, #md, .prio').forEach((x) => x.closest('.slide') && x.matches('.tabs') && x.remove());
    return `<section class="pg${full ? ' full' : ''}"><div class="in">${c.outerHTML}</div></section>`; }).join('');
  return imprimeix({ titol, fonts, css, cos, w: 1600, h: 900,
    extraCss: `:root{${rootStyle}}body{background:var(--bg,#fff)}section.pg{background:var(--bg,#fff)}section.pg>.in{position:absolute;left:80px;top:56px;width:1000px;transform-origin:0 0}
      section.pg.full>.in{left:0;top:0;width:1600px;height:900px}section.pg.full>.in>*{min-height:900px;height:900px;box-sizing:border-box;margin:0}section.pg.full>.in>section.idea{display:flex;flex-direction:column;justify-content:center;padding:0 120px}section.pg.full>.in>section.idea p{font-size:52px;line-height:1.2;max-width:1300px}
      section.pg .slide{margin:0;border:0;padding:0;max-width:none}section.pg .slide h2{margin-top:0}.conf,.nav{display:none!important}`,
    ajusta: (d) => d.querySelectorAll('section.pg:not(.full)>.in').forEach((x) => { const h = x.scrollHeight, k = Math.min(1.44, 788 / h); x.style.transform = `scale(${k})`; x.style.left = Math.round(80 + (1440 - 1000 * k) / 2) + 'px'; x.style.top = Math.max(48, Math.round((900 - h * k) / 2 - 20)) + 'px'; }) });
}

export async function descarregaPDF({ slug, SC, F, B, foto, titol }) {
  // presentació definitiva: idèntica amb les hipòtesis validades; amb hipòtesis noves, només Viladecans en sap actualitzar les xifres
  if (SC.oficial !== 'onsom' && !ACTUALITZA[slug]) return pdfWeb(titol || document.title);
  let K; try { K = await carrega(slug); } catch { return pdfWeb(titol || document.title); }
  const off = (on) => ({ ...F, hipotesis: F.hipotesis.map((h) => ({ ...h, actiu: on(h) })) });
  return imprimeix(K, SC.oficial === 'onsom' ? null : (d) => {
    const SD = escenari(off((h) => !!h.terra), B, { n: 2000 }), SDP = escenari(off((h) => !!h.terra || h.tipus === 'participacio' || h.tipus === 'mobilitzacio'), B, { n: 2000 });
    ACTUALITZA[slug](d, { SC, SD, SDP, F, foto }); });
}
const ACTUALITZA = { viladecans: actualitza };
