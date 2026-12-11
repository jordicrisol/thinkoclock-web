// Informe interactiu d'un municipi (infera/<municipi>): la presentació definitiva convertida en pàgina,
// amb mapes per secció, explorador de perfils i el pas a pas de la projecció.
import LOGO_PSC from './img/logo_psc_blanc.svg';
import { escenari } from './engine.js';
import { descarregaPDF, pdfWeb } from './pdf.js';
import { col, nom, n0, n1, pc, sg, esc, initTip, hbars, divbars, lines, hemicycle, choropleth, ramp, setRampBg, table } from './lib.js';

const FAMN = { Comuns: 'COM', Junts: 'JUN', Vox: 'VOX', Altres: 'ALT' };
const $ = (s, r = document) => r.querySelector(s);

const LOGO = { PSC: 'data:image/svg+xml;base64,' + LOGO_PSC };
let FX = null, BX = null;
export async function render(I0, D, F0, B) {
  FX = F0; BX = B;
  setRampBg([255, 255, 255]); initTip();
  draw(I0, D, escenari(F0, B, { n: 5000 }), { foto: F0.foto, inicial: true });
  // escenari publicat des del panell INFERA (xifrat amb la contrasenya del client)
  try {
    const K = `infera-${I0.slug}-pw`; const pw = sessionStorage.getItem(K) || localStorage.getItem(K); if (!pw) return;
    const r = await fetch('escenari.enc?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const E = await r.json(); const u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
    const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(E.salt), iterations: E.it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const J = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(E.iv) }, k, u(E.ct))));
    if (J.slug !== I0.slug || !J.hipotesis) return;
    const y = scrollY; draw(I0, D, escenari({ ...F0, hipotesis: J.hipotesis }, B, { n: 5000 }), J); scrollTo(0, y);
  } catch (e) { console.warn('escenari publicat no disponible', e); }
}

function draw(I0, D, SC, PUB) {
  // valors de l'escenari dins dels textos ({{psc}}, {{falten}}…)
  const P0 = I0.partit, psc = SC.ple[P0] || 0, FA = SC.falten || {};
  const TK = { psc, pct: n1(SC.pct), falten: n0(Math.round(FA.central / 5) * 5), baixa: n0(Math.round(FA.baixa / 10) * 10), alta: n0(Math.round(FA.alta / 10) * 10), t0: n1(SC.turnout[0]).replace(',0', ''), t1: n1(SC.turnout[1]).replace(',0', ''),
    perSeccio: n0(Math.round((FA.central || 0) / (I0.projeccio.seccions || 47))) };
  const fill = (x) => typeof x === 'string' ? x.replace(/\{\{(\w+)\}\}/g, (m, k) => TK[k] ?? m) : Array.isArray(x) ? x.map(fill) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v)])) : x;
  const I = fill(I0);
  if (PUB?.foto) I.projeccio.foto = I.projeccio.foto.map((f, i) => [PUB.foto[i] || f[0], f[1], f[2]]);
  document.documentElement.style.setProperty('--c', I.color);
  const CM = I0.ciutat.mapa || { camp: 'renda', capa: 'renda', titol: 'Dues ciutats en una', lead: 'La línia de la renda és també la línia del vot: el PSC és més fort on la renda és més baixa.', src: "Font: INE, Atlas de Distribució de Renda de les Llars 2024, traslladat al seccionat censal de 2026.", tercos: ['Terç més pobre', 'Terç més ric'] };
  const TX = I0.textos || {};
  const S = D.seccions, F = D.geo.s26; const TM = (SC.turnout[0] + SC.turnout[1]) / 2; const NM = (f) => (I.noms && I.noms[f]) || nom(f); const MO = { skip: I.mapSkip || 0 };
  const ids = Object.keys(S).sort();
  const p = { ...I.projeccio, pct: SC.pct, vots: SC.vots, ple: SC.ple, forquilla: SC.forquilla, probMajoria: SC.probMajoria,
    pas: SC.pas.map((x) => [x.label, x.txt || '', x.pct, x.d]), afegeix: SC.afegeix || '',
    interval: SC.interval ? `entre el ${pc(SC.interval[0])} i el ${pc(SC.interval[1])}` : '' };
  const TR = `${TK.t0}–${TK.t1}%`;

  // ---------------- capes de mapa ----------------
  const q = (vals, k = 5) => { const v = vals.filter((x) => x != null).sort((a, b) => a - b); return Array.from({ length: k - 1 }, (_, i) => v[Math.floor(v.length * (i + 1) / k)]); };
  const bin = (x, br) => br.filter((b) => x >= b).length;
  function layer(key) {
    const def = {
      psc: { t: 'Vot al PSC', c: col('PSC'), v: (s) => S[s].p.PSC, f: (x) => pc(x) },
      dpsc: { t: TX.dpscTitol || 'Variació del PSC (29N − 23J)', c: '#7a1d22', v: (s) => S[s].dPSC == null ? null : -S[s].dPSC, f: (x) => sg(-x) + ' punts', inv: true },
      pp: { t: 'Vot al PP', c: col('PP'), v: (s) => S[s].p.PP, f: (x) => pc(x) },
      vox: { t: 'Vot a Vox', c: col('VOX'), v: (s) => S[s].p.VOX, f: (x) => pc(x) },
      esq: { t: 'ERC + Comuns', c: '#d18a00', v: (s) => (S[s].p.ERC || 0) + (S[s].p.COM || 0), f: (x) => pc(x) },
      part: { t: 'Participació', c: '#3b3c40', v: (s) => S[s].part, f: (x) => pc(x) },
      renda: { t: 'Renda neta per llar', c: '#1c6a74', v: (s) => S[s].renda, f: (x) => n0(x) + ' €' },
      bossa: { t: 'Bossa socialista', c: '#2f9e5b', v: (s) => S[s].bossa, f: (x) => n0(x) + ' vots' },
      abstJoves: { t: 'Joves (18–44) que no van votar', c: '#3b3c40', v: (s) => S[s].abstJoves, f: (x) => n0(x) + ' persones' },
      voxRB: { t: 'Votants de Vox de renda baixa', c: col('VOX'), v: (s) => S[s].voxRB, f: (x) => n0(x) + ' vots' },
      ac24: { t: 'Aliança Catalana (Parlament 2024)', c: '#3d5a80', v: (s) => S[s].ac24, f: (x) => pc(x) },
      partM23: { t: 'Participació a les municipals de 2023', c: '#3b3c40', v: (s) => S[s].partM23, f: (x) => pc(x) },
      jun: { t: 'Vot a Junts', c: col('JUN'), v: (s) => S[s].p.JUN, f: (x) => pc(x) },
      nous: { t: 'Votants del 29N que no van votar a les municipals', c: '#3b3c40', v: (s) => S[s].nous, f: (x) => n0(x) + ' persones' },
      voxv: { t: 'Vots de Vox el 29N', c: col('VOX'), v: (s) => S[s].voxv, f: (x) => n0(x) + ' vots' },
    }[key];
    const vals = ids.map(def.v); const br = q(vals);
    return { ...def, br, fill: (s) => { const x = def.v(s); return x == null ? '#e9e6df' : ramp(def.c, (bin(x, br) + .5) / 5); },
      legend: () => { const lo = Math.min(...vals.filter((x) => x != null)), hi = Math.max(...vals.filter((x) => x != null)); const edges = [lo, ...br, hi];
        return `<div class="legend">${edges.slice(0, 5).map((e, i) => `<span><i style="background:${ramp(def.c, (i + .5) / 5)}"></i>${def.f(def.inv ? -edges[i + 1] : e)}${def.inv ? '' : ''}</span>`).join('')}</div><div class="src" style="margin-top:0">${def.inv ? 'Més fosc: el PSC hi perd més.' : 'Més fosc: valor més alt.'} Cinc trams amb el mateix nombre de seccions.</div>`; } };
  }
  const tipCol = Object.fromEntries((D.perfils?.tipologia || []).map((t) => [t.id, t.color]));
  const secTip = (s, extra = '') => { const x = S[s]; return `<b>Secció ${s}</b>${extra}<br>PSC ${pc(x.p.PSC)} · PP ${pc(x.p.PP)} · Vox ${pc(x.p.VOX)}<br>ERC ${pc(x.p.ERC)} · Comuns ${pc(x.p.COM)} · Participació ${pc(x.part)}`; };
  const drawMap = (key, { hl } = {}) => {
    if (key === 'tipus') return choropleth(F, (s) => S[s] && { fill: hl && !hl.includes(s) ? '#e9e6df' : tipCol[S[s].tipus] || '#999', tip: secTip(s, ` · <b>${esc(S[s].tipus)}</b>`) }, MO);
    const L = layer(key);
    return choropleth(F, (s) => S[s] && { fill: hl && !hl.includes(s) ? '#ece9e2' : L.fill(s), tip: secTip(s, `<br><b>${esc(L.t)}: ${L.f(L.inv ? -L.v(s) : L.v(s))}</b>`) }, MO);
  };
  function detail(s) {
    const x = S[s]; if (!x) return '<p class="src">Passa per sobre d’una secció o toca-la per veure’n el detall.</p>';
    const rows = ['PSC', 'PP', 'ERC', 'VOX', 'COM', 'JUN'].map((f) => ({ label: nom(f), v: x.p[f] || 0, color: col(f) }));
    return `<h4>Secció ${s}</h4><div class="m">${esc(x.tipus || '')} · cens ${n0(x.cens)} · participació ${pc(x.part)}${x.renda ? ` · renda per llar ${n0(x.renda)} €` : ''}</div>
      ${hbars(rows, { w: 420, rowH: 26, lab: 70, max: 50 })}
      <p class="src">${x.dPSC != null ? `PSC respecte al 23J: <b>${sg(x.dPSC)} punts</b>${x.grup ? ' (secció redibuixada, comparada en conjunt)' : ''}. ` : ''}${x.bossa != null ? `Bossa socialista: <b>${n0(x.bossa)}</b> vots · joves que no voten: <b>${n0(x.abstJoves)}</b>.` : ''}</p>`;
  }

  // ---------------- perfils ----------------
  const P = D.perfils?.municipi || [];
  const pg = (g) => P.find((x) => x.grup === g);
  const pbars = (g) => { const x = pg(g); if (!x) return '';
    const rows = ['PSC', 'PP', 'ERC', 'Vox', 'Comuns', 'Junts', 'Altres'].map((k) => ({ label: nom(FAMN[k] || k), v: x[k], color: col(FAMN[k] || k), tip: `<b>${nom(FAMN[k] || k)}</b> · ${pc(x[k])} del vot${x[k + '_m'] ? ` (±${String(x[k + '_m']).replace('.', ',')})` : ''}` }));
    return hbars(rows, { w: 560, rowH: 30, lab: 80, max: 55 }) + `<p class="src">Abstenció del grup: <b>${pc(x.Abst)}</b> del cens · ${n0(x.n)} electors. % sobre el vot emès; entre parèntesis, el marge d'error en passar per sobre.</p>`; };
  const pct = (g, k) => pg(g)?.[k];

  // ---------------- HTML ----------------
  const r29 = D.resultat;
  const chapters = [['ciutat', '1 · La ciutat'], ['29n', '2 · El 29N'], ['perfils', '3 · Qui vota'], ['projeccio', '4 · Projecció 2027'], ['accio', '5 · Què en fem'], ['annex', 'Annex']];
  document.body.innerHTML = `
  <header class="cover"><div class="top"><div><b>THINK</b> <span>| O'CLOCK</span></div><div>${esc(I.client)}</div></div>${LOGO[I.partit] ? `<img class="logo" src="${LOGO[I.partit]}" alt="Logotip del ${esc(I.partit)}">` : ''}
    <div class="mid"><div class="ey">${esc(I.client)}</div><h1>${esc(I.titol)}</h1><div class="sub">${esc(I.subtitol)}</div></div>
    <div class="foot">${esc(I.peu)}</div></header>
  ${I.esborrany ? `<div style="background:#fff3cd;color:#5c4400;padding:12px 6vw;font-size:14px;border-bottom:1px solid #e9d8a6"><b>Esborrany per revisar.</b> ${esc(I.esborrany)}</div>` : ''}
  <section class="idea"><div class="ey" style="font:700 13px var(--mono);letter-spacing:.16em;text-transform:uppercase;opacity:.8;margin-bottom:14px">La idea en una frase</div><p>${esc(I.idea[0])} <span>${esc(I.idea[1])}</span></p></section>
  <nav class="nav">${chapters.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}<span class="sp"></span><button class="lab" id="pdf" type="button" style="border:0;cursor:pointer;font:inherit;margin-right:8px">Descarregar PDF ↓</button>${I.laboratori ? `<a class="lab" href="${I.laboratori}" target="_blank" rel="noopener">Laboratori d'escenaris ↗</a>` : ''}</nav>

  <section class="ch" id="ciutat"><div class="k">1 · La ciutat avui</div>
    <div class="slide"><h2>${esc(I.ciutat.titol)}</h2>
      <div class="kpis">${I.ciutat.kpis.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
      <p class="src">Fonts: ${esc(I.ciutat.font)}</p></div>
    ${CM && S[ids[0]][CM.camp] != null ? `<div class="slide"><h2>${esc(CM.titol)}</h2><p class="lead">${esc(CM.lead)}</p>
      <div class="mapbox"><div id="m-renda"></div><div class="side" id="renda-side"></div></div><p class="src">${esc(CM.src)}</p></div>` : ''}
  </section>

  <section class="ch" id="29n"><div class="k">2 · El 29N</div>
    <div class="slide"><h2>El PSC guanya amb ${Math.trunc(r29[0].p - r29[1].p)} punts d'avantatge</h2>
      <p class="lead">Participació del ${pc(D.participacio29n)}: ${n1(D.participacio29n - D.participacio23J)} punts més que el 23J. La marca vertical és el resultat del 23J de 2023.</p>
      <div class="row"><div>${hbars(r29.map((x) => ({ label: NM(x.f), v: x.p, ref: x.p23, color: col(x.f), txt: `${pc(x.p)} <tspan class="ax">(${pc(x.p23)})</tspan>` })), { w: 640, rowH: 36, lab: 90, refLabel: '23J' })}</div>
      <div class="side"><p>% sobre vots vàlids. Entre parèntesis, les generals del 23J de 2023.</p>${table(['', '29N', 'vots', '23J'], r29.map((x) => [NM(x.f), pc(x.p), n0(x.v), pc(x.p23)]))}</div></div>
      <p class="src">${esc(TX.r29Src || "Font: recompte del 29N per secció censal (Ministeri de l'Interior), sense vot exterior.")}</p></div>
    <div class="slide"><h2>${n0(Math.round((D.votants[1] - D.votants[0]) / 100) * 100)} votants més, i el PSC ${r29[0].v - r29[0].v23 > 500 ? 'en suma alguns' : r29[0].v >= r29[0].v23 ? 'en guanya pocs' : 'no en suma cap'}</h2>
      <p class="lead">Diferència de vots entre el 23J i el 29N. El PSC passa de ${n0(r29[0].v23)} a ${n0(r29[0].v)} vots (${sg(r29[0].v - r29[0].v23, 0)}).</p>
      <div style="max-width:820px">${divbars(D.saldos.map((x) => ({ label: NM(x.f), v: x.d, color: col(x.f) })), { w: 720, rowH: 34, lab: 130 })}</div>
      <p class="src">Saldos nets de vots, no trasllats entre partits. «Altres i blanc» inclou el vot nul i els partits que no es presenten al 29N.</p></div>
    <div class="slide"><h2>El vot municipal del PSC té terra i sostre</h2>
      <div class="row"><div>${lines([{ label: 'Municipals', color: col('PSC'), pts: D.serie.M }, { label: 'Generals', color: '#8b8c90', dash: true, pts: D.serie.G }], { w: 640, h: 300, ymin: TX.serieY?.[0] ?? 20, ymax: TX.serieY?.[1] ?? 50, yt: TX.serieYt || [20, 30, 40, 50], xt: TX.serieXt || [2015, 2019, 2023, 2026.9], marks: [{ x: 2027.4, y: p.pct, color: col('PSC'), label: `2027 ≈ ${pc(p.pct)}`, tip: `<b>2027 · estimació de l'equip</b>: ${pc(p.pct)}` }], xmax: 2027.4 })}</div>
      <div class="side">${(TX.serie || []).map((t) => `<p>${t}</p>`).join('')}</div></div>
      <p class="src">${esc(TX.serieSrc || '')} El cercle és l'estimació 2027 de l'equip (${pc(p.pct)}). Fonts: Dades Obertes de Catalunya, Ministeri de l'Interior.</p></div>
    <div class="slide"><h2>Secció per secció</h2><p class="lead">Tria el mapa i passa per sobre de cada secció (o toca-la) per veure'n el resultat.</p>
      <div class="tabs" id="t-map">${(I0.mapes || [['psc', 'Vot al PSC'], ['dpsc', 'On baixa el PSC'], ['pp', 'PP'], ['vox', 'Vox'], ['esq', 'ERC + Comuns'], ['part', 'Participació']]).map(([k, t], i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
      <div class="mapbox"><div><div id="m-29n"></div><div id="l-29n"></div></div><div class="detail" id="d-29n"></div></div>
      <p class="src">${esc(TX.mapaPeu || '% sobre vots vàlids al 29N. Seccionat censal de 2026.')} ${esc(TX.mapaSrc || 'Les seccions redibuixades el 2026 es comparen amb el 23J en conjunt.')}</p></div>
  </section>

  ${P.length ? `<section class="ch" id="perfils"><div class="k">3 · Qui vota el PSC</div>
    <div class="slide"><h2>Com més gran és l'elector, més vota PSC</h2>
      <div class="cards3">${[['18-44 anys', '18 a 44 anys'], ['45-64 anys', '45 a 64 anys'], ['65+ anys', '65 anys o més']].map(([g, t]) => { const x = pg(g); const o = ['PP', 'ERC', 'Vox', 'Comuns'].sort((a, b) => x[b] - x[a]); return `<div class="pcard"><div class="g">${t}</div><b>${n0(x.PSC)}%</b><p>vota PSC. ${o.map((k) => `${NM(FAMN[k] || k)}, ${n0(x[k])}%`).join('; ')}.</p></div>`; }).join('')}</div>
      <p class="lead" style="margin-top:18px">${TX.joves || ''}</p></div>
    <div class="slide"><h2>Explora el vot per perfil</h2><p class="lead">Estimació del vot de cada grup al 29N. Tria un perfil.</p>
      <div class="tabs" id="t-perf">${P.filter((x) => x.grup !== 'Total').map((x, i) => `<button data-g="${esc(x.grup)}" class="${i ? '' : 'on'}">${esc(x.grup)}</button>`).join('')}</div>
      <div class="row"><div id="perf"></div><div class="side">${(D.perfils.lectura || []).slice(0, 3).map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>
      <p class="src">${esc(D.perfils.font)} ${esc(TX.perfilsMarge || "Marge d'error entre ±2 i ±7 punts segons el grup.")}</p></div>
    <div class="slide"><div class="dark"><div class="k" style="color:#ff8a8f">El punt feble</div><h2 style="color:#fff">${esc(TX.febleTitol || 'Entre els homes joves, Vox i el PSC empaten')}</h2>
      <div class="row eq" style="margin-top:20px">${[['Homes 18-44', 'Homes de 18 a 44 anys'], ['Dones 18-44', 'Dones de 18 a 44 anys']].map(([g, t]) => { const x = pg(g); const a = ['PSC', 'Vox', 'ERC', 'PP'].sort((u, w) => x[w] - x[u]).slice(0, TX.febleN || 2); return `<div><div class="g" style="font:700 13px var(--mono);opacity:.7;text-transform:uppercase">${t}</div>${a.map((k, i) => `<div class="vs" style="color:${k === 'PSC' ? '#ff8a8f' : i ? 'rgba(255,255,255,.8)' : '#5fd38a'};font-size:${a.length > 2 ? '30px' : ''}">${NM(FAMN[k] || k)} ${pc(x[k])}</div>`).join('')}<p>Abstenció: <b>${pc(x.Abst)}</b>.</p></div>`; }).join('')}</div>
      <p style="font-size:13px">${esc(TX.febleNota || `Entre els homes joves, la diferència entre Vox i el PSC és dins del marge d'error (±${String(pg('Homes 18-44')?.Vox_m).replace('.', ',')} punts): és un empat.`)}</p></div></div>
    <div class="slide"><h2>${esc(TX.tipusTitol || 'Cinc tipus de barri')}</h2><p class="lead">Cada secció rep el tret on més s'allunya de la mitjana de la ciutat al 29N. És una eina per ordenar el treball de camp. Toca un tipus per veure on és.</p>
      <div class="mapbox"><div id="m-tipus"></div><div id="tipus-l"></div></div></div>
  </section>` : ''}

  <section class="ch" id="projeccio"><div class="k">4 · Projecció municipals 2027</div>
    <div class="slide"><h2>No és només el 29N: tres capes d'anàlisi</h2>
      <div class="layers">${p.capes.map(([b, s, h, t]) => `<div><b>${b}</b><div style="font-size:13px;opacity:.75">${esc(s)}</div><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div>
      <p class="src">Validació: municipals de 1995 a 2023 de 12 municipis; error mitjà del mètode escollit, 3,3 punts per partit. ${esc(TX.capesSrc ?? "Hipòtesis de l'equip pendents de contrastar amb el baròmetre municipal del GESOP (gener de 2027).")}</p></div>
    <div class="slide"><h2>Del ${pc(p.pas[0][2])} de 2023 al ${pc(p.pct)}: pas a pas</h2>
      <div class="pas" id="pas">${p.pas.map(([t, s, v, d]) => `<div class="st"><div><b>${esc(t)}</b><small>${esc(s)}</small></div><div class="bar"><i style="width:0" data-w="${v * 2}"></i></div><div class="v">${pc(v)}</div><div class="d">${d == null ? '' : sg(d)}</div></div>`).join('')}
        <div class="res"><b>${psc} regidors</b><span>Després ho repetim 5.000 vegades amb els errors reals que el mètode ha comès en el passat: en 8 de cada 10 casos surten entre ${String(p.forquilla).replace('–', ' i ')} regidors, i ${p.kpi === 'primera' ? `el PSC és primera força en un ${SC.probPrimera}%` : `la majoria absoluta en un ${p.probMajoria}%`}.</span></div></div>
      <p class="src">Vot del PSC sobre vots vàlids; barres sobre una escala del 0 al 50%. ${esc(p.pasNota)}</p></div>
    <div class="slide"><h2>A les municipals vota menys gent. Per al 2027: ${TR}</h2>
      <div class="row"><div>${lines([['M', 'Municipals', col('PSC')], ['G', 'Generals', '#3b3c40'], ['A', 'Autonòmiques', '#9a9ba0'], ['E', 'Europees', '#c9c6be']].map(([k, l, c]) => ({ label: l, color: c, pts: D.participacio[k] || [], dots: k === 'M' || k === 'G' })), { w: 660, h: 300, ymin: 30, ymax: 90, yt: [30, 45, 60, 75, 90], xt: [1979, 1991, 2003, 2015, 2027], xmax: 2028, band: { x0: 2026.6, x1: 2027.4, y0: SC.turnout[0], y1: SC.turnout[1], color: col('PSC'), tip: `<b>Maig 2027</b>: ${TR}` } })}</div>
      <div class="side"><div class="stats"><div><b>${TR}</b><span>participació que preveu l'equip de dades de Think O'Clock per al maig de 2027</span></div></div>
      <p style="margin-top:14px">El 29N va votar el ${n0(D.participacio29n)}%. A les municipals, el ${n0((D.participacio.M.find((x) => x[0] === 2019) || [])[1])}% el 2019 i el ${n0((D.participacio.M.find((x) => x[0] === 2023) || [])[1])}% el 2023.</p><p>Cada punt de participació són uns <b>${n0(Math.round(D.cens29 / 1000) * 10)} votants</b>. Amb menys participació, <b>el PSC hi guanya</b>: el seu vot és el més mobilitzat.</p></div></div>
      <p class="src">Votants sobre cens, sense vot exterior. Mobilització diferencial estimada amb 12 municipis (1995–2023): uns 0,4 punts de PSC per cada punt menys de participació.</p></div>
    <div class="slide"><h2>${psc} regidors${p.kpi === 'primera' ? (SC.probPrimera >= 50 ? `: primera força en ${Math.round(SC.probPrimera / 10)} de cada 10 escenaris` : `: primera força en un ${SC.probPrimera}% dels escenaris`) : psc >= p.majoria ? ': majoria absoluta' : `, a ${p.majoria - psc === 1 ? 'un' : p.majoria - psc} de la majoria`}</h2>
      <div class="row"><div><div style="max-width:600px;margin:0 auto">${hemicycle(p.ple, p.total, { w: 600, majority: p.majoria, ghost: p.majoria })}</div><p class="src" style="text-align:center">El cercle discontinu marca el regidor ${p.majoria}, el de la majoria.</p></div>
      <div class="stats"><div><b>${pc(p.pct)}</b><span>del vot estimat per al PSC: uns ${n0(p.vots)} vots amb una participació del ${n1(TM).replace(',0', '')}%</span></div><div><b>${p.forquilla}</b><span>regidors en 8 de cada 10 escenaris simulats</span></div>${p.kpi === 'primera' ? `<div><b>${SC.probPrimera}%</b><span>dels escenaris, el PSC és primera força (majoria absoluta: ${p.probMajoria}%)</span></div>` : `<div><b>${p.probMajoria}%</b><span>dels escenaris arriben a la majoria absoluta: ${p.probMajoria < 30 ? 'encara és lluny' : p.probMajoria < 60 ? 'és a tocar, però no està guanyada' : "és l'escenari més probable, però no està guanyada"}</span></div>`}</div></div>
      <p class="src"><b>Què hi afegeix l'equip:</b> ${esc(p.afegeix)}. Marge d'error: ${p.error} punts; en 8 de cada 10 escenaris, ${esc(p.interval)}. Simulador, motor estadístic v2.1, 5.000 simulacions.</p></div>
    <div class="slide"><h2>El nostre terra, on som i el que volem</h2>
      <div class="foto">${p.foto.map(([b, h, t], i) => `<div class="${'abc'[i]}"><b>${b}</b><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div>
      <p class="src">Vots que falten: vots addicionals del PSC necessaris perquè el regidor ${p.objectiu === 'seguent' ? psc + 1 : p.majoria} li toqui per D'Hondt, amb la resta de partits com a l'escenari de l'equip.</p></div>
    <div class="slide"><h2>${esc(TX.bossesTitol || "La majoria es juga en pocs centenars de vots. N'hi ha milers a l'abast")}</h2><p class="lead">Toca cada bossa per veure on viu.</p>
      <div class="bosses" id="bosses">${I.bosses.map(([v, t, s, k], i) => `<button data-k="${k || ''}" ${k && S[ids[0]][k] != null ? '' : 'disabled'} class="${i ? '' : 'on'}"><b>${n0(v)}</b><strong>${esc(t)}</strong><span>${esc(s)}</span></button>`).join('')}</div>
      <div class="mapbox"><div><div id="m-bossa"></div><div id="l-bossa"></div></div><div class="side" id="s-bossa"></div></div>
      <p class="src">${esc(TX.bossesSrc || 'La bossa surt del recompte (vots del PSC al 29N menys vots a les municipals de 2023). La resta són estimacions del model de perfils per secció, arrodonides a la centena.')}</p></div>
  </section>

  <section class="ch" id="accio"><div class="k">5 · Conclusions i prioritats</div>
    <div class="slide"><h2>Sis idees per entendre el 29N</h2><div class="concl">${I.conclusions.map(([b, t]) => `<div><p style="margin:0"><b>${esc(b)}</b><span>${esc(t)}</span></p></div>`).join('')}</div></div>
    <div class="slide"><h2>Quatre prioritats per al 2027</h2><p class="lead">Toca una prioritat per veure les seccions on es concreta.</p>
      <div class="row"><div class="prio" id="prio">${I.prioritats.map(([b, t, s], i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><b>${esc(b)}</b><span>${esc(t)}</span></button>`).join('')}</div><div id="m-prio"></div></div></div>
  </section>

  <section class="ch" id="annex"><div class="k">Annex</div>
    <div class="slide"><h2>D'on surten les dades</h2><div class="annex">
      <div>${I.annex.fonts.map(([b, t]) => `<p><b>${esc(b)}:</b> ${esc(t)}</p>`).join('')}</div>
      <div class="g"><b>${esc(I.annex.gesopTitol || "Preparat per al GESOP")}</b><p style="margin-top:8px">${esc(I.annex.gesop)}</p></div>
      <div class="x"><b>Document estrictament confidencial</b><p style="margin-top:8px">${esc(I.annex.confidencial)}</p></div></div></div>
  </section>
  <footer class="end"><div><div style="font:700 13px var(--mono);letter-spacing:.14em;text-transform:uppercase;opacity:.8">${esc(I.client)} · ${esc(I.titol)}</div><h2>Gràcies</h2><p>${esc(I.tancament)}</p></div>
    <div style="text-align:right">${I.laboratori ? `<a class="btn w" href="${I.laboratori}" target="_blank" rel="noopener">Obrir el laboratori d'escenaris ↗</a>` : ''}${LOGO[I.partit] ? `<img class="logo-end" src="${LOGO[I.partit]}" alt="Logotip del ${esc(I.partit)}">` : ''}<p style="margin-top:16px;font-size:14px;opacity:.85">THINK O'CLOCK · Consultoria política i estratègia electoral</p></div></footer>
  <div class="conf">Confidencial${PUB && !PUB.inicial ? ` · escenari actualitzat el ${new Date(PUB.publicat).toLocaleDateString('ca-ES')}` : ''}</div>`;

  if ($('#pdf')) $('#pdf').onclick = async (e) => { const b = e.currentTarget, t = b.textContent; b.disabled = true; b.textContent = 'Preparant el PDF…';
    try { await (I0.pdf ? descarregaPDF({ slug: I0.slug, SC, F: FX, B: BX, foto: (PUB?.foto || FX.foto || []).map((x, i) => x || I.projeccio.foto[i][0]), titol: I0.titol }) : pdfWeb(I0.titol)); } catch (x) { console.error(x); alert("No s'ha pogut preparar el PDF."); } finally { b.disabled = false; b.textContent = t; } };
  // mapes
  const bindDetail = (box, out) => { const h = (e) => { const t = e.target.closest('path[data-tip]'); if (!t) return; const sid = t.dataset.s; if (sid) out.innerHTML = detail(sid); };
    box.addEventListener('mouseover', h); box.addEventListener('click', h); };
  const setMap = (k) => { $('#m-29n').innerHTML = drawMap(k); $('#l-29n').innerHTML = layer(k).legend(); };
  setMap('psc'); $('#d-29n').innerHTML = detail(null); bindDetail($('#m-29n'), $('#d-29n'));
  $('#t-map').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#t-map .on')?.classList.remove('on'); b.classList.add('on'); setMap(b.dataset.k); });
  if ($('#m-renda')) { $('#m-renda').innerHTML = drawMap(CM.capa); const K = CM.camp, LL = layer(CM.capa); const rs = ids.filter((s) => S[s][K] != null).sort((a, b) => S[a][K] - S[b][K]);
    const lo = rs.slice(0, Math.ceil(rs.length / 3)), hi = rs.slice(-Math.ceil(rs.length / 3)); const av = (a, k) => a.reduce((t, s) => t + S[s].p[k], 0) / a.length;
    $('#renda-side').innerHTML = LL.legend() + `<p style="margin-top:14px">De <b>${LL.f(S[rs[0]][K])}</b> a la secció ${rs[0]} a <b>${LL.f(S[rs[rs.length - 1]][K])}</b> a la ${rs[rs.length - 1]}.</p>` +
      hbars([{ label: CM.tercos[0], v: av(lo, 'PSC'), color: col('PSC') }, { label: CM.tercos[1], v: av(hi, 'PSC'), color: ramp(col('PSC'), .45) }], { w: 420, lab: 150, rowH: 32, max: 50 }) + `<p class="src">Vot mitjà al PSC el 29N a les seccions de cada terç.</p>`; }
  if ($('#perf')) {
    const setP = (g) => $('#perf').innerHTML = pbars(g); setP(P.find((x) => x.grup !== 'Total').grup);
    $('#t-perf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#t-perf .on')?.classList.remove('on'); b.classList.add('on'); setP(b.dataset.g); });
    const T = D.perfils.tipologia, cnt = D.tipusCompte; let sel = null;
    const drawT = () => { $('#m-tipus').innerHTML = drawMap('tipus', { hl: sel && ids.filter((s) => S[s].tipus === sel) });
      $('#tipus-l').innerHTML = T.map((t) => `<button class="tt" data-t="${esc(t.id)}" style="display:block;width:100%;text-align:left;font:inherit;background:${sel === t.id ? '#fff' : 'transparent'};border:1px solid ${sel === t.id ? 'var(--line2)' : 'transparent'};border-radius:10px;padding:8px 10px;margin-bottom:4px;cursor:pointer;color:inherit"><b><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${t.color};margin-right:8px"></i>${esc(t.id)}</b> · ${cnt[t.id] || 0} seccions<br><span style="font-size:13.5px;color:var(--ink2)">${esc(t.text)}</span></button>`).join(''); };
    drawT(); $('#tipus-l').addEventListener('click', (e) => { const b = e.target.closest('.tt'); if (!b) return; sel = sel === b.dataset.t ? null : b.dataset.t; drawT(); });
  }
  // bosses
  const setB = (k) => { if (!k) return; const L = layer(k); $('#m-bossa').innerHTML = drawMap(k); $('#l-bossa').innerHTML = L.legend();
    const top = ids.filter((s) => S[s][k] != null).sort((a, b) => S[b][k] - S[a][k]).slice(0, 6);
    $('#s-bossa').innerHTML = `<b>${esc(L.t)}: les sis seccions amb més</b>` + hbars(top.map((s) => ({ label: s, v: S[s][k], color: L.c, txt: n0(S[s][k]) })), { w: 400, lab: 60, rowH: 28, fmt: n0 }); };
  setB(I.bosses.find((b) => b[3] && S[ids[0]][b[3]] != null)?.[3]);
  $('#bosses').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; $('#bosses .on')?.classList.remove('on'); b.classList.add('on'); setB(b.dataset.k); });
  // prioritats
  const setPr = (i) => { const s = I.prioritats[i][2], ly = I.prioritats[i][3];
    if (ly) { $('#m-prio').innerHTML = drawMap(ly, s.length ? { hl: s } : {}) + `<p class="src">${esc(layer(ly).t)}${s.length ? ` · seccions destacades: ${s.join(', ')}` : ''}.</p>`; return; } $('#m-prio').innerHTML = s.length ? drawMap(i === 0 && S[ids[0]].bossa != null ? 'bossa' : 'pp', { hl: s }) + `<p class="src">Seccions destacades: ${s.join(', ')}.</p>` : (i === 1 && S[ids[0]].abstJoves != null ? drawMap('abstJoves') + `<p class="src">Joves (18–44) que no van votar el 29N, per secció.</p>` : drawMap('esq') + `<p class="src">Vot a ERC + Comuns el 29N, per secció.</p>`); };
  setPr(0); $('#prio').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#prio .on')?.classList.remove('on'); b.classList.add('on'); setPr(+b.dataset.i); });
  // pas a pas en entrar a la pantalla
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) return; [...en.target.querySelectorAll('.st')].forEach((st, i) => setTimeout(() => { st.classList.add('in'); const b = st.querySelector('i'); b.style.width = b.dataset.w + '%'; }, i * 380)); io.unobserve(en.target); }), { threshold: .3 });
  io.observe($('#pas'));
  // navegació activa
  const secs = chapters.map(([id]) => document.getElementById(id)).filter(Boolean);
  addEventListener('scroll', () => { let cur = secs[0]?.id; secs.forEach((s) => { if (s.getBoundingClientRect().top < 120) cur = s.id; }); document.querySelectorAll('.nav a[href^="#"]').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur)); }, { passive: true });
}
