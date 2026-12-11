// Informe interactiu d'ERC per a qualsevol municipi (plantilla del kit de Mollet): «<Municipi> després del 29N».
// Tot surt de la fitxa (privat/<slug>/model.json), de les dades públiques (informes/<slug>-dades.json) i dels textos (privat/<slug>/informe.json).
// Si el municipi té el 29N per secció, els mapes són del 29N; si no, de les municipals de 2023.
import LOGO_ERC from './img/logo_erc.svg';
import { escenari } from './engine.js';
import { descarregaPDF, pdfWeb } from './pdf.js';
import { COL, col, nom, n0, n1, n2, pc, sg, esc, initTip, hbars, lines, hemicycle, choropleth, ramp, setRampBg, table } from './lib.js';
const $ = (s, r = document) => r.querySelector(s);
const NAVY = '#0f1b33', LOGO = 'data:image/svg+xml;base64,' + LOGO_ERC;
const ORD = ['', 'primera', 'segona', 'tercera', 'quarta', 'cinquena', 'sisena'];
let SD = null, FX = null; // escenari només amb dades i fitxa

let FXP = null, BXP = null;
export async function render(I0, D, F0, B) {
  FXP = F0; BXP = B;
  setRampBg([255, 255, 255]); initTip(); FX = F0;
  SD = escenari({ ...F0, hipotesis: F0.hipotesis.map((h) => ({ ...h, actiu: !!h.terra })) }, B, { n: 5000 });
  draw(I0, D, escenari(F0, B, { n: 5000 }), { foto: F0.foto, inicial: true });
  try { // escenari publicat des del panell INFERA
    const K = `infera-${I0.slug}-pw`; const pw = sessionStorage.getItem(K) || localStorage.getItem(K); if (!pw) return;
    const r = await fetch('escenari.enc?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const E = await r.json(); const u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
    const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(E.salt), iterations: E.it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const J = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(E.iv) }, k, u(E.ct))));
    if (J.slug !== I0.slug || !J.hipotesis) return; const y = scrollY; draw(I0, D, escenari({ ...F0, hipotesis: J.hipotesis }, B, { n: 5000 }), J); scrollTo(0, y);
  } catch (e) { console.warn('escenari publicat no disponible', e); }
}

function draw(I0, D, SC, PUB) {
  COL.ERC = I0.color;
  const P = I0.partit, C = I0.color, mine = SC.ple[P] || 0, F = SC.falten || {}, NM = (f) => I0.noms?.[f] || nom(f);
  const REG = FX.regidors, MAJ = FX.majoria, PM = FX.partitMajoria, R23 = FX.real2023?.regidors ?? 0, MUN = I0.municipi;
  const coal = SC.coalicions || [], best = coal.filter(([t]) => t.includes('ERC')).sort((a, b) => b[1] - a[1])[0];
  const TK = { erc: mine, forq: SC.forquilla.replace('–', ' i '), falten: n0(F.central), maj: SC.probMajoria, primera: SC.probPrimera, segona: SC.probSegona, pct: pc(SC.pct),
    primera10: Math.round(SC.probPrimera / 10), best: best ? best[0] : '—', bestP: best ? best[1] : '—', pm: PM ? NM(PM) : '', majReg: MAJ };
  const fill = (x) => typeof x === 'string' ? x.replace(/\{\{(\w+)\}\}/g, (m, k) => TK[k] ?? m) : Array.isArray(x) ? x.map(fill) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v)])) : x;
  const I = fill(I0), S = D.seccions, G = D.geo.s26, ids = Object.keys(S).sort(), NS = ids.length, B29 = D.base === 'G2026';
  const foto = PUB?.foto || ['', '', ''];
  const T0 = n1(SC.turnout[0]).replace(',0', ''), T1 = n1(SC.turnout[1]).replace(',0', ''), TR = `${T0}–${T1}%`, TM = (SC.turnout[0] + SC.turnout[1]) / 2;
  const R29 = D.resultat, me = R29.find((x) => x.f === P) || { p: 0, p23: 0, v: 0 }, rank = R29.indexOf(me) + 1;
  // capes de mapa (29N si n'hi ha per secció; si no, municipals de 2023)
  const q = (vals) => { const v = vals.filter((x) => x != null).sort((a, b) => a - b); return [1, 2, 3, 4].map((i) => v[Math.floor(v.length * i / 5)]); };
  const base = B29 ? 'el 29N' : 'a les municipals de 2023';
  const LAY = { erc: [B29 ? 'ERC + Podem el 29N' : 'ERC a les municipals de 2023', C, (s) => S[s].p.ERC, (x) => pc(x)],
    d: [B29 ? 'Creixement respecte del 23J' : 'Municipals − generals (2023)', '#b4471b', (s) => S[s].d, (x) => sg(x) + ' punts'],
    dorm: ["Vot d'ERC «dormit» (29N − municipals 2023)", NAVY, (s) => S[s].dorm, (x) => sg(x, 0) + ' vots'],
    m23: ["Vots d'ERC a les municipals de 2023", NAVY, (s) => S[s].ercM23, (x) => n0(x) + ' vots'],
    psc: [`PSC ${base}`, col('PSC'), (s) => S[s].p.PSC, (x) => pc(x)], jun: [`Junts ${base}`, col('JUN'), (s) => S[s].p.JUN, (x) => pc(x)],
    part: [`Participació ${base}`, '#4a4f57', (s) => S[s].part, (x) => pc(x)] };
  const map = (k, hl) => { const [t, c, v, f] = LAY[k], br = q(ids.map(v));
    return { svg: choropleth(G, (s) => S[s] && { fill: v(s) == null ? '#e9e6df' : hl && !hl.includes(s) ? '#ece6dc' : ramp(c, (br.filter((b) => v(s) >= b).length + .5) / 5), tip: `<b>Secció ${s}</b><br>${esc(t)}: <b>${v(s) == null ? 'sense dada' : f(v(s))}</b><br>ERC ${pc(S[s].p.ERC || 0)} · PSC ${pc(S[s].p.PSC || 0)} · Junts ${pc(S[s].p.JUN || 0)}<br>ERC municipals 2023: ${n0(S[s].ercM23)} vots${B29 ? ` · 29N: ${n0(S[s].vots)}` : ''}` }, { skip: I.mapSkip || 0 }),
      legend: `<div class="legend">${[Math.min(...ids.map(v).filter((x) => x != null)), ...br].map((e, i) => `<span><i style="background:${ramp(c, (i + .5) / 5)}"></i>${f(e)}</span>`).join('')}</div><p class="src" style="margin-top:0">Més fosc: valor més alt. Cinc trams amb el mateix nombre de seccions.</p>` }; };
  const topK = B29 ? 'dorm' : 'm23', top8 = ids.slice().sort((a, b) => (S[b][topK] ?? -1e9) - (S[a][topK] ?? -1e9)).slice(0, 8);
  const serE = D.serie.filter((x) => x.ERC > 0), serP = D.serie.filter((x) => x.PSC > 0);
  const sM = (id) => D.serie.find((x) => x.id === id) || {}, rat = sM('M20231').ERC && sM('G20231').ERC ? sM('M20231').ERC / sM('G20231').ERC : null;
  const M19 = sM('M20191').ERC, pM = (y) => (D.participacio.M || []).find((x) => x[0] === y)?.[1];
  const mob = FX.hipotesis.find((h) => h.tipus === 'mobilitzacio')?.elasticitats || {};
  const n10 = Math.round(D.cens29 / 1000) * 10;
  const chapters = [['29n', '1 · El 29N'], ['projeccio', '2 · Projecció 2027'], ['accio', '3 · Conclusions'], ['catalunya', '4 · Tot Catalunya'], ['annex', 'Annex']];
  const pmReg = PM ? SC.ple[PM] || 0 : 0;
  document.body.innerHTML = `
  <header class="cover" style="background:#f1dccb;color:${NAVY}"><div class="top"><div><b>THINK</b> <span>| O'CLOCK</span></div><img src="${LOGO}" alt="Logotip d'Esquerra Republicana" style="height:34px;width:auto"></div>
    <div class="mid"><div class="ey" style="color:${C}">${esc(I.client)}</div><h1 style="color:${NAVY}">${esc(MUN)}<br><span style="color:${C}">després del 29N</span></h1><div class="sub">${esc(I.subtitol)}</div></div><div class="foot" style="border-color:rgba(15,27,51,.25)">${esc(I.peu)}</div></header>
  ${I.esborrany ? `<div style="background:#fff3cd;color:#5c4400;padding:12px 6vw;font-size:14px;border-bottom:1px solid #e9d8a6"><b>Esborrany per revisar.</b> ${esc(I.esborrany)}</div>` : ''}
  <section class="idea" style="background:#fbf6f0;color:${NAVY}"><div style="font:700 13px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:${C};margin-bottom:14px">La idea principal</div><p>${esc(I.idea)}</p></section>
  <nav class="nav">${chapters.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}<span class="sp"></span><button class="lab" id="pdf" type="button" style="border:0;cursor:pointer;font:inherit;margin-right:8px">Descarregar PDF ↓</button>${I.laboratori ? `<a class="lab" href="${I.laboratori}" target="_blank" rel="noopener">Simulador ↗</a>` : ''}</nav>

  <section class="ch" id="29n"><div class="k">1 · El 29N a ${esc(MUN)}</div>
    <div class="slide"><h2>ERC + Podem és ${ORD[rank] || rank + 'a'} força el 29N${me.p >= 1.9 * me.p23 ? ' i dobla el resultat del 23J' : ` i passa del ${pc(me.p23)} al ${pc(me.p)}`}</h2>
      <p class="lead">Participació del ${pc(D.participacio29n)}: ${n0(D.participacio29n - D.participacio23J)} punts més que el 23J. La marca vertical és el resultat del 23J de 2023 (ERC sola; Podem anava amb Sumar).</p>
      <div class="row"><div>${hbars(R29.map((x) => ({ label: NM(x.f), v: x.p, ref: x.p23, color: col(x.f), txt: `${pc(x.p)} <tspan class="ax">(${pc(x.p23)})</tspan>` })), { w: 640, rowH: 36, lab: 110, refLabel: '23J' })}</div>
      <div class="side">${table(['', '29N', 'vots', '23J'], R29.map((x) => [NM(x.f), pc(x.p), n0(x.v), pc(x.p23)]))}</div></div>
      <p class="src">% sobre vots vàlids. Font: Ministeri de l'Interior, escrutini provisional al 100% (${n0(D.erc29)} vots d'ERC + Podem).</p></div>
    <div class="slide"><h2>${rat && rat > 1 ? 'ERC rendeix més a les municipals que a les generals' : "El vot d'ERC a les municipals i a les generals"}</h2>
      <div class="row"><div>${lines([{ label: 'ERC', color: C, pts: serE.map((x) => [x.any, x.ERC]) }, { label: 'PSC', color: '#8b8c90', dash: true, pts: serP.map((x) => [x.any, x.PSC]) }], { w: 640, h: 300, ymin: 0, ymax: 50, yt: [0, 10, 20, 30, 40, 50], xt: [2015, 2017, 2019, 2021, 2023, 2026.9],
          marks: serE.filter((x) => x.t === 'M').map((x) => ({ x: x.any, y: x.ERC, color: C, tip: `<b>ERC · municipals ${Math.floor(x.any)}</b>: ${pc(x.ERC)}` })) })}</div>
      <div class="side">${rat ? `<div class="stats"><div><b style="color:${C}">×${n2(rat)}</b><span>el vot municipal d'ERC el 2023 respecte de les generals (${pc(sM('M20231').ERC)} contra ${pc(sM('G20231').ERC)})</span></div></div>` : ''}<p style="margin-top:14px">${M19 ? `A les municipals de 2019 ERC va treure el <b>${pc(M19)}</b>; el 2023, el <b>${pc(sM('M20231').ERC)}</b>. ` : ''}El 29N, a les generals, ERC + Podem és al <b>${pc(me.p)}</b>.</p></div></div>
      <p class="src">Cercles buits: municipals. 2026: ERC + Podem. Fonts: Dades Obertes de Catalunya i Ministeri de l'Interior.</p></div>
    <div class="slide"><h2>Secció per secció</h2><p class="lead">${B29 ? `ERC + Podem passa del 20% en ${ids.filter((s) => S[s].p.ERC >= 19.95).length} de les ${NS} seccions i creix a ${ids.filter((s) => S[s].d > 0).length} (de mitjana, ${sg(ids.reduce((a, s) => a + (S[s].d || 0), 0) / NS)} punts).` : `Encara no tenim el 29N per secció censal a ${esc(MUN)}: els mapes són de les municipals de 2023. ERC hi passa del 20% en ${ids.filter((s) => S[s].p.ERC >= 19.95).length} de les ${NS} seccions.`} Tria el mapa.</p>
      <div class="tabs" id="t-map">${(B29 ? [['erc', 'ERC + Podem'], ['d', 'Creixement vs 23J'], ['dorm', 'Vot dormit'], ['psc', 'PSC'], ['part', 'Participació']] : [['erc', 'ERC 2023'], ['d', 'Municipals − generals'], ['m23', 'Vots d\'ERC'], ['psc', 'PSC'], ['jun', 'Junts'], ['part', 'Participació']]).map(([k, t], i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
      <div class="mapbox"><div><div id="m"></div><div id="ml"></div></div><div class="detail" id="md"><p class="src">Passa per sobre d'una secció o toca-la.</p></div></div>
      <p class="src">${B29 ? "Una part del creixement és de Podem, que el 23J anava amb Sumar. Font: recompte del 29N per mesa, sumat per secció; seccionat de l'INE de 2026." : "Font: Dades Obertes de Catalunya, municipals de 2023 i generals del 23J per secció censal."}</p></div>
    ${B29 ? `<div class="slide"><h2>${n0(D.erc29 - D.ercM23)} vots d'ERC del 29N no hi eren al maig de 2023</h2>
      <p class="lead">ERC + Podem va treure ${n0(D.erc29)} vots el 29N. ERC, a les municipals de 2023, ${n0(D.ercM23)}. Les vuit seccions amb més diferència sumen ${n0(top8.reduce((a, s) => a + S[s].dorm, 0))} vots.</p>
      <div class="row eq"><div>${map('dorm', top8).svg}</div><div>${table(['Secció', 'Maig 2023', '29N', 'Diferència'], top8.map((s) => [s, n0(S[s].ercM23), n0(S[s].vots), `<b>${sg(S[s].dorm, 0)}</b>`]))}<p class="src">Inclou el vot de Podem, que el model no compta sencer com a vot d'ERC.</p></div></div></div>`
    : `<div class="slide"><h2>On és el vot municipal d'ERC</h2>
      <p class="lead">ERC va treure ${n0(D.ercM23)} vots a les municipals de 2023 i ${n0(D.ercG23)} al 23J; el 29N, ERC + Podem en va treure ${n0(D.erc29)}. Les vuit seccions amb més vots d'ERC a les municipals en sumen ${n0(top8.reduce((a, s) => a + S[s].ercM23, 0))}.</p>
      <div class="row eq"><div>${map('m23', top8).svg}</div><div>${table(['Secció', 'Municipals 2023', '23J', 'Diferència'], top8.map((s) => [s, n0(S[s].ercM23), n0(S[s].ercG23), `<b>${sg(S[s].propi, 0)}</b>`]))}<p class="src">Diferència: vots d'ERC a les municipals menys vots al 23J, a la mateixa secció.</p></div></div></div>`}
  </section>

  <section class="ch" id="projeccio"><div class="k">2 · Projecció municipals 2027</div>
    <div class="slide"><h2>No és només el 29N: tres capes d'anàlisi</h2>
      <div class="layers">${I.capes.map(([b, s, h, t]) => `<div><b>${b}</b><div style="font-size:13px;opacity:.75">${esc(s)}</div><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div></div>
    <div class="slide"><h2>Del ${pc(SC.pas[0].pct)} de 2023 al ${pc(SC.pct)}: pas a pas</h2>
      <div class="pas" id="pas">${SC.pas.map((x) => `<div class="st"><div><b>${esc(x.label)}</b><small>${esc(x.txt || '')}</small></div><div class="bar"><i style="width:0" data-w="${x.pct * 100 / 30}"></i></div><div class="v">${pc(x.pct)}</div><div class="d">${x.d == null ? '' : sg(x.d)}</div></div>`).join('')}
        <div class="res" style="background:${NAVY}"><b>${mine} regidors${mine > R23 ? `, ${mine - R23 === 1 ? 'un' : mine - R23} més que el 2023` : mine < R23 ? `, ${R23 - mine === 1 ? 'un' : R23 - mine} menys que el 2023` : ', els mateixos que el 2023'}</b><span>Ho repetim 5.000 vegades amb els errors reals que el mètode ha comès en el passat: en 8 de cada 10 casos surten entre ${SC.forquilla.replace('–', ' i ')} regidors. ERC és primera força en el ${SC.probPrimera}% dels escenaris${SC.probSegona ? ` i segona en el ${SC.probSegona}%` : ''}.</span></div></div>
      <p class="src">Vot d'ERC sobre vots vàlids; barres sobre una escala del 0 al 30%. Motor S2, escenari de l'equip. Les hipòtesis de l'equip són supòsits; el terra i la participació s'estimen amb dades.</p></div>
    <div class="slide"><h2>A les municipals vota menys gent. Per al 2027: ${TR}</h2>
      <div class="row"><div>${lines([['M', 'Municipals', C], ['G', 'Generals', NAVY], ['A', 'Autonòmiques', '#9a9ba0'], ['E', 'Europees', '#c9c6be']].map(([k, l, c]) => ({ label: l, color: c, pts: D.participacio[k] || [], dots: k === 'M' || k === 'G' })), { w: 660, h: 300, ymin: 30, ymax: 90, yt: [30, 45, 60, 75, 90], xt: [1979, 1991, 2003, 2015, 2027], xmax: 2028, band: { x0: 2026.6, x1: 2027.4, y0: SC.turnout[0], y1: SC.turnout[1], color: C, tip: `<b>Maig 2027</b>: ${TR}` } })}</div>
      <div class="side"><p>El 29N va votar el <b>${n0(D.participacio29n)}%</b>. A les municipals, el ${n0(pM(2019))}% el 2019 i el ${n0(pM(2023))}% el 2023.</p><p>Cada punt de participació són uns <b>${n0(n10)} votants</b>.${mob.ERC ? ` Per cada punt per sota del previst, ERC perd ${n2(-mob.ERC)} punts i el PSC en guanya ${n2(mob.PSC || 0)}.` : ''}</p></div></div>
      <p class="src">Votants sobre cens. Participació prevista: model T1 (municipals anteriors i canvi a les generals). Mobilització diferencial estimada amb 12 municipis (1995–2023).</p></div>
    <div class="slide"><h2>${mine} regidors d'ERC${PM ? `${pmReg >= MAJ ? ` i ${esc(NM(PM))} amb majoria absoluta` : ` i ${esc(NM(PM))} sense majoria absoluta`}` : SC.probPrimera >= 50 ? ', primera força' : ''}</h2>
      <div class="row"><div><div style="max-width:600px;margin:0 auto">${hemicycle(SC.ple, REG, { w: 600, majority: MAJ })}</div><p class="src" style="text-align:center">Majoria absoluta: ${MAJ} de ${REG}.${SC.shares.AC && !SC.ple.AC ? ` Aliança Catalana queda al ${n2(SC.shares.AC)}%, per sota de la barrera del 5%.` : ''}</p></div>
      <div class="stats"><div><b style="color:${C}">${pc(SC.pct)}</b><span>del vot per a ERC: uns ${n0(SC.vots)} vots amb una participació del ${n1(TM).replace(',0', '')}% (${n0(D.ercM23)} el 2023)</span></div>
        <div><b style="color:${C}">${SC.probPrimera}%</b><span>dels escenaris, ERC és primera força</span></div>
        ${PM ? `<div><b style="color:${C}">${SC.probMajoria}%</b><span>dels escenaris, ${esc(NM(PM))} té majoria absoluta</span></div>` : `<div><b style="color:${C}">${SC.forquilla}</b><span>regidors d'ERC en 8 de cada 10 escenaris</span></div>`}</div></div>
      <p class="src"><b>Què hi afegeix l'equip:</b> ${esc(SC.afegeix || '')}. Marge d'error: ±2,4 punts en el vot d'ERC (error mitjà del mètode en 86 municipals).</p></div>
    <div class="slide"><h2>Qui pot sumar ${MAJ}</h2>
      <div class="row"><div>${hbars(coal.map(([t, v], i) => ({ label: t, v, ref: SD?.coalicions[i]?.[1] ?? null, color: t.includes('ERC') ? C : '#8b8c90', txt: `${v}%` })), { w: 640, rowH: 38, lab: 220, max: 100, fmt: (v) => v + '%', refLabel: 'Només amb dades' })}</div>
      <div class="side">${best ? `<p><b>${esc(best[0])}</b> suma ${MAJ} regidors en el <b>${best[1]}%</b> dels escenaris: és la majoria amb ERC més probable.</p>` : ''}${(I.coalicionsText || []).map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>
      <p class="src">% dels 5.000 escenaris simulats en què cada combinació suma almenys ${MAJ} regidors. La marca és el valor només amb dades (sense hipòtesis i amb la participació del model).</p></div>
    <div class="slide"><h2>El nostre terra, on som i el que volem</h2>
      <div class="foto"><div class="a"><b>${esc(foto[0] || String(SD.ple[P] || 0))}</b><h4>El nostre terra</h4><p>El que dona el model només amb dades: ${pc(SD.pct)} i ${SD.ple[P] || 0} regidors (entre ${SD.forquilla.replace('–', ' i ')}).</p></div>
        <div class="b" style="background:#f7d3bf"><b>${esc(foto[1] || String(mine))}</b><h4>On estimem que som</h4><p>Amb el 29N i una participació del ${n1(TM).replace(',0', '')}%: ${pc(SC.pct)} i uns ${n0(SC.vots)} vots.${SC.coixi ? ` El regidor ${mine} té un coixí d'uns ${n0(SC.coixi)} vots.` : ''}</p></div>
        <div class="c" style="background:${C}"><b>${esc(foto[2] || String(mine + 1))}</b><h4>El desitjable</h4><p>${F.central ? `Ens falten ≈ ${n0(F.central)} vots: ${F.baixa ? n0(F.baixa) : 'ja hi som'} amb una participació del ${T0}%; ${F.alta ? `${n0(F.alta)} amb el ${T1}%` : `amb el ${T1}%, ja hi som`}. Uns ${n0(Math.round(F.central / NS))} vots per secció censal.` : 'Amb aquest escenari ja hi som.'}</p></div></div>
      <p class="src">Vots que falten: vots addicionals d'ERC perquè el regidor següent li toqui per D'Hondt, amb la resta de partits com a l'escenari de l'equip.</p></div>
  </section>

  <section class="ch" id="accio"><div class="k">3 · Conclusions</div>
    <div class="slide"><div class="dark" style="background:${NAVY}"><h2 style="color:#fff">Sis coses que ens diu el 29N</h2><div class="concl" style="margin-top:18px">${I.conclusions.map(([b, t]) => `<div><p style="margin:0;color:#fff"><b>${esc(b)}</b> <span style="color:rgba(255,255,255,.75)">${esc(t)}</span></p></div>`).join('')}</div></div></div>
    <div class="slide"><h2>On posar l'esforç fins al maig</h2><p class="lead">Toca una prioritat per veure-la al mapa.</p>
      <div class="row"><div class="prio" id="prio">${I.prioritats.map(([b, t, k], i) => `<button data-i="${i}" data-k="${k || ''}" class="${i ? '' : 'on'}"><b>${esc(b)}</b><span>${esc(t)}</span></button>`).join('')}</div><div id="m-prio"></div></div></div>
  </section>

  <section class="ch" id="catalunya"><div class="k">4 · Del municipi a tot Catalunya</div>
    <div class="slide"><h2>El que hem fet a ${esc(MUN)} es pot fer a qualsevol municipi on ERC es presenti</h2><p class="lead">El mateix mètode, les mateixes fonts oficials i el mateix control de qualitat: una lectura comparable, municipi per municipi, del vot d'ERC del 29N i del que pot valer al maig.</p>
      <div class="layers" style="grid-template-columns:repeat(4,1fr)">${I.peces.map(([h, t], i) => `<div><b>${i + 1}</b><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div>
      <p class="src">Amb diversos municipis, el model millora: cada municipi nou afina l'estimació de tots els altres, i permet ordenar on el 29N d'ERC té més recorregut municipal.</p></div>
  </section>

  <section class="ch" id="annex"><div class="k">Annex · Mètode i fonts</div>
    <div class="slide"><h2>D'on surten les xifres</h2><div class="annex">${I.annex.map(([b, t], i) => `<div class="${i === 2 ? 'g' : ''}"><p><b>${esc(b)}</b></p><p>${esc(t)}</p></div>`).join('')}</div>
      <div class="dark" style="background:${NAVY};margin-top:16px;padding:18px"><p style="margin:0"><b style="color:#fff">Document confidencial.</b> ${esc(I.confidencial)}</p></div></div>
  </section>
  <footer class="end" style="background:#f1dccb;color:${NAVY}"><div><h2 style="color:${C}">Gràcies.</h2><p>${esc(I.titol)} · desembre de 2026</p></div><div style="text-align:right"><img src="${LOGO}" alt="Logotip d'Esquerra Republicana" style="height:44px;width:auto;display:block;margin:0 0 14px auto"><p style="font:700 22px var(--mono)">THINK | O'CLOCK</p></div></footer>
  <div class="conf">Confidencial${PUB && !PUB.inicial ? ` · escenari actualitzat el ${new Date(PUB.publicat).toLocaleDateString('ca-ES')}` : ''}</div>`;

  document.documentElement.style.setProperty('--c', C); document.documentElement.style.setProperty('--bg', '#f8f1e9');
  if ($('#pdf')) $('#pdf').onclick = async (e) => { const b = e.currentTarget, t = b.textContent; b.disabled = true; b.textContent = 'Preparant el PDF…';
    try { await (I0.pdf ? descarregaPDF({ slug: I0.slug, SC, F: FXP, B: BXP, foto: PUB?.foto || FXP.foto || [], titol: I0.titol }) : pdfWeb(I0.titol)); } catch (x) { console.error(x); alert("No s'ha pogut preparar el PDF."); } finally { b.disabled = false; b.textContent = t; } };
  const setM = (k) => { const x = map(k); $('#m').innerHTML = x.svg; $('#ml').innerHTML = x.legend; }; setM('erc');
  $('#t-map').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#t-map .on')?.classList.remove('on'); b.classList.add('on'); setM(b.dataset.k); });
  $('#m').addEventListener('mouseover', (e) => { const t = e.target.closest('path[data-s]'); if (!t) return; const s = t.dataset.s, x = S[s]; if (!x) return;
    const fams = R29.map((r) => r.f).filter((f) => x.p[f] != null).concat(Object.keys(x.p).filter((f) => !R29.some((r) => r.f === f) && x.p[f] >= 3));
    $('#md').innerHTML = `<h4>Secció ${s}</h4><div class="m">cens ${n0(x.cens)} · participació ${pc(x.part)} · ${base}</div>${hbars(fams.slice(0, 8).map((f) => ({ label: NM(f), v: x.p[f] || 0, color: col(f) })), { w: 420, rowH: 26, lab: 100, max: 50 })}<p class="src">${B29 ? `ERC respecte del 23J: <b>${sg(x.d)} punts</b>. Vots d'ERC: ${n0(x.ercM23)} (municipals 2023) → ${n0(x.vots)} (29N).` : `ERC a les municipals respecte del 23J: <b>${x.d == null ? '—' : sg(x.d) + ' punts'}</b>. Vots d'ERC: ${n0(x.ercM23)} (municipals) i ${n0(x.ercG23)} (23J).`}</p>`; });
  const setP = (i) => { const k = I.prioritats[i][2]; $('#m-prio').innerHTML = k && LAY[k] ? map(k, i === 0 ? top8 : null).svg + `<p class="src">${esc(LAY[k][0])}${i === 0 ? `: les vuit seccions amb més ${B29 ? 'vot dormit' : "vots d'ERC"}` : ''}.</p>` : `<div class="dark" style="background:${NAVY}"><p style="margin:0">Les hipòtesis de l'equip es poden recalibrar amb una enquesta municipal, i la projecció s'actualitza en aquesta mateixa pàgina.</p></div>`; };
  setP(0); $('#prio').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#prio .on')?.classList.remove('on'); b.classList.add('on'); setP(+b.dataset.i); });
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) return; [...en.target.querySelectorAll('.st')].forEach((st, i) => setTimeout(() => { st.classList.add('in'); const b = st.querySelector('i'); b.style.width = Math.min(100, b.dataset.w) + '%'; }, i * 380)); io.unobserve(en.target); }), { threshold: .3 });
  io.observe($('#pas'));
  const secs = chapters.map(([id]) => document.getElementById(id));
  addEventListener('scroll', () => { let cur = secs[0].id; secs.forEach((s) => { if (s.getBoundingClientRect().top < 120) cur = s.id; }); document.querySelectorAll('.nav a[href^="#"]').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur)); }, { passive: true });
}
