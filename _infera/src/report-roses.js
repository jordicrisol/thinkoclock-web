// Informe interactiu «Roses després del 29N» (client ERC - SOM Roses), a partir de la presentació definitiva.
// Les xifres de la projecció surten del motor únic (engine.js) amb la fitxa d'hipòtesis publicada.
import { escenari } from './engine.js';
import { COL, col, nom, n0, n1, pc, sg, esc, initTip, hbars, lines, hemicycle, choropleth, ramp, setRampBg, table } from './lib.js';
const $ = (s, r = document) => r.querySelector(s);
const NAVY = '#0B1830', SAND = '#EBD3BC', SOFT = '#F4E7DA', OTX = '#B23A1E';
let SD = null;

export async function render(I0, D, F0, B) {
  setRampBg([255, 255, 255]); initTip();
  SD = escenari({ ...F0, hipotesis: F0.hipotesis.map((h) => ({ ...h, actiu: !!h.terra })) }, B, { n: 5000 });
  draw(I0, D, escenari(F0, B, { n: 5000 }), { foto: F0.foto, inicial: true });
  try {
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
  COL.ERC = I0.color; COL.LLI = '#7a5aa6'; COL.GDP = '#9aa5b1';
  const P = I0.partit, C = I0.color, mine = SC.ple[P] || 0, F = SC.falten || {}, NM = (f) => I0.noms?.[f] || nom(f);
  const coal = Object.fromEntries((SC.coalicions || []).map(([k, v]) => [k, v]));
  const dreta = ['PP', 'VOX', 'AC'].reduce((a, f) => a + (SC.shares[f] || 0), 0), dretaReg = ['PP', 'VOX', 'AC'].reduce((a, f) => a + (SC.ple[f] || 0), 0);
  const TK = { erc: mine, falten: n0(Math.round((F.central || 0) / 10) * 10), primera10: Math.round(SC.probPrimera / 10), terraReg: SD.ple[P] || 0, pjlp: coal['PSC + Junts + Lliures + PP'] ?? '—', dreta: n0(dreta), dretaReg };
  const fill = (x) => typeof x === 'string' ? x.replace(/\{\{(\w+)\}\}/g, (m, k) => TK[k] ?? m) : Array.isArray(x) ? x.map(fill) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v)])) : x;
  const I = fill(I0), S = D.seccions, G = D.geo, ids = Object.keys(S).sort();
  const foto = PUB?.foto || ['', '', ''];
  const T0 = n1(SC.turnout[0]).replace(',0', ''), T1 = n1(SC.turnout[1]).replace(',0', ''), TM = (SC.turnout[0] + SC.turnout[1]) / 2, TR = `${T0}–${T1}%`;
  const q = (vals) => { const v = vals.filter((x) => x != null).sort((a, b) => a - b); return [1, 2, 3, 4].map((i) => v[Math.floor(v.length * i / 5)]); };
  const LAY = { erc: ['ERC-SOM a les municipals de 2023', C, (s) => S[s].erc, (x) => pc(x)], var: ['Vot municipal − generals (2023)', OTX, (s) => S[s].var, (x) => sg(x) + ' p.'],
    dreta: ['PP + Vox + Aliança (Parlament 2024)', NAVY, (s) => S[s].dreta, (x) => pc(x)], ac: ['Aliança Catalana (Parlament 2024)', '#3d5a80', (s) => S[s].ac, (x) => pc(x)],
    part: ['Participació a les municipals de 2023', '#4a4f57', (s) => S[s].part, (x) => pc(x)], potencial: ['Vots potencials per a ERC-SOM', C, (s) => S[s].potencial, (x) => n0(x) + ' vots'],
    gdp: ['Vots de Gent del Poble (2023)', '#7c8591', (s) => S[s].gdpVots, (x) => n0(x) + ' vots'] };
  const map = (k, hl) => { const [t, c, v, f] = LAY[k], br = q(ids.map(v));
    return { svg: choropleth(G, (s) => S[s] && { fill: hl && !hl.includes(s) ? '#efe6dc' : ramp(c, (br.filter((b) => v(s) >= b).length + .5) / 5), tip: `<b>Secció ${s}</b><br>${esc(t)}: <b>${f(v(s))}</b><br>ERC-SOM ${pc(S[s].erc)} · PSC ${pc(S[s].psc)} · Junts ${pc(S[s].jun)} · participació ${pc(S[s].part)}` }, { skip: 2 }),
      legend: `<div class="legend">${[Math.min(...ids.map(v).filter((x) => x != null)), ...br].map((e, i) => `<span><i style="background:${ramp(c, (i + .5) / 5)}"></i>${f(e)}</span>`).join('')}</div>` }; };
  const pf = D.perfils, pbar = (o, order) => hbars((order || Object.keys(o)).filter((k) => o[k]).map((k) => ({ label: k.replace('De ', '').replace(' anys', ''), v: o[k].erc, color: o[k].erc >= pf.total.erc ? C : ramp(C, .45), tip: `<b>${esc(k)}</b>: ${pc(o[k].erc)} vota ERC · ${n0(o[k].n)} persones` })), { w: 520, rowH: 34, lab: 170, max: 45, refLabel: 'mitjana' });
  const r29 = D.r29, chapters = [['ciutat', '1 · Roses avui'], ['29n', '2 · El 29N'], ['perfils', '3 · Qui vota ERC'], ['projeccio', '4 · Projecció 2027'], ['accio', '5 · Conclusions'], ['annex', 'Annex']];
  const prio = D.prioritats.slice().sort((a, b) => b.potencial - a.potencial);
  document.body.innerHTML = `
  <header class="cover" style="background:${NAVY}"><div class="top"><div><b>THINK</b> <span>| O'CLOCK</span></div><div style="color:${C}">ERC · SOM ROSES</div></div>
    <div class="mid"><div class="ey" style="color:${SAND}">${esc(I.client)}</div><h1>Roses<br><span style="color:${C}">després del 29N</span></h1><div class="sub">${esc(I.subtitol)}</div></div><div class="foot">${esc(I.peu)}</div></header>
  <section class="idea" style="background:${SOFT};color:${NAVY}"><div style="font:700 13px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:${OTX};margin-bottom:14px">La idea de l'informe</div><p>${esc(I.idea)}</p></section>
  <nav class="nav">${chapters.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}<span class="sp"></span>${I.laboratori ? `<a class="lab" href="${I.laboratori}" target="_blank" rel="noopener">Simulador ↗</a>` : ''}</nav>

  <section class="ch" id="ciutat"><div class="k">1 · Roses avui</div>
    <div class="slide"><h2>Una vila de 20.000 habitants que vota molt menys del que és</h2>
      <div class="kpis" style="grid-template-columns:repeat(4,1fr)">${I.ciutat.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div><p class="src">${esc(I.ciutatNota)} Font: INE, padró 2025 i 2022; Generalitat, cens electoral 2023.</p></div>
    <div class="slide"><h2>Les dues Roses: on es vota i on no</h2><div class="mapbox"><div>${map('part').svg}${map('part').legend}</div>
      <div>${table(['Secció', 'Participació 2023', 'Abstencionistes'], ids.slice().sort((a, b) => S[b].part - S[a].part).map((s) => [s, pc(S[s].part), n0(S[s].abst)]))}<p class="src">La secció 01-003 només vota un 28%: hi ha 882 abstencionistes, la bossa més gran de la vila.</p></div></div></div>
  </section>

  <section class="ch" id="29n"><div class="k">2 · El 29N a Roses</div>
    <div class="slide"><h2>El 29N, el PSC guanya i la dreta suma gairebé 4 de cada 10 vots</h2><p class="lead">Participació del ${pc(r29.participacio)} (${n0(r29.votants)} votants sobre ${n0(r29.cens)} electors). ERC es va presentar amb Podem. La marca vertical és el 23J.</p>
      <div class="row"><div>${hbars(r29.partits.filter((x) => x.fam !== 'ALT').map((x) => ({ label: x.fam === 'ERC' ? 'ERC + Podem' : NM(x.fam), v: x.p29, ref: x.p23, color: col(x.fam), txt: `${pc(x.p29)} <tspan class="ax">(${pc(x.p23)})</tspan>` })), { w: 640, rowH: 36, lab: 120, refLabel: '23J' })}</div>
      <div class="side">${table(['', '23J', '29N', 'Diferència'], r29.partits.map((x) => [x.fam === 'ERC' ? 'ERC (+ Podem)' : x.fam === 'COM' ? 'Comuns / Sumar' : NM(x.fam), n0(x.v23), n0(x.v29), `<b>${sg(x.v29 - x.v23, 0)}</b>`]))}<p class="src">Van votar ${n0(r29.votants - r29.votants23)} persones més. ERC guanya 397 vots, però una part són de Podem, que el 23J anava amb Sumar.</p></div></div>
      <p class="src">Font: Ministeri de l'Interior (29N) i Generalitat (23J).</p></div>
    <div class="slide"><h2>A les municipals ERC-SOM treu el doble que a les generals: el terra és un 21–24%</h2>
      ${lines([{ label: 'Municipals', color: C, pts: D.serie.M }, { label: 'Generals', color: NAVY, dash: true, pts: D.serie.G }], { w: 900, h: 300, ymin: 0, ymax: 30, yt: [0, 10, 20, 30], xt: [1995, 2003, 2011, 2019, 2026.9], marks: [{ x: 2027.4, y: SC.pct, color: C, label: `2027 ≈ ${pc(SC.pct)}`, tip: `<b>2027 · estimació de l'equip</b>: ${pc(SC.pct)}` }], xmax: 2027.4 })}
      <p class="src">% sobre vots vàlids. 2026: ERC + Podem. Font: Generalitat de Catalunya, resultats electorals per secció censal; elaboració Think O'Clock.</p></div>
    <div class="slide"><h2>On és el vot</h2><p class="lead">Tria el mapa. El vot d'ERC-SOM és repartit: cap secció baixa del 19%.</p>
      <div class="tabs" id="t-map">${[['erc', 'ERC-SOM 2023'], ['var', 'Municipal − generals'], ['dreta', 'La dreta (2024)'], ['ac', 'Aliança (2024)'], ['part', 'Participació']].map(([k, t], i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
      <div class="mapbox"><div><div id="m"></div><div id="ml"></div></div><div class="detail" id="md"><p class="src">Passa per sobre d'una secció o toca-la.</p></div></div>
      <p class="src">Roses té 11 seccions censals. El 29N per secció encara no és disponible. Font: Generalitat de Catalunya; elaboració Think O'Clock.</p></div>
  </section>

  <section class="ch" id="perfils"><div class="k">3 · Qui vota ERC</div>
    <div class="slide"><h2>ERC atrau els més joves i els de 50 a 64; el forat és entre 25 i 49 anys</h2>
      <div class="row"><div>${pbar(pf.EDAT_GR, ['De 18 a 24 anys', 'De 25 a 34 anys', 'De 35 a 49 anys', 'De 50 a 64 anys', 'Més de 64 anys'])}</div><div class="side"><p>De cada 100 persones de 25 a 49 anys que diuen a qui votarien, només una de cada cinc tria ERC.</p><p class="src">Mostra petita per als 18–24 anys (50 persones): xifra orientativa. Color fort: per sobre de la mitjana (${pc(pf.total.erc)}).</p></div></div></div>
    <div class="slide"><h2>El votant d'ERC és de classe mitjana: FP o batxillerat i ingressos mitjans</h2>
      <div class="row eq"><div><b>Per estudis</b>${pbar(pf.estudis, ['Obligatoris o menys', 'Batxillerat o FP', 'Universitaris'])}</div><div><b>Per ingressos de la llar (mensuals)</b>${pbar(pf.renda, ['Fins a 1.200 €', '1.200–2.400 €', 'Més de 2.400 €'])}</div></div></div>
    <div class="slide"><div class="dark" style="background:${NAVY}"><h2 style="color:#fff">El punt feble: els veïns nascuts fora de Catalunya i els castellanoparlants</h2>
      <div class="row eq" style="margin-top:16px">${[['Per lloc de naixement', pf.LLOC_NAIX], ['Per llengua materna', pf.LLENGUA_PRIMERA_1_3]].map(([t, o]) => `<div><div style="font:700 13px var(--mono);opacity:.7;text-transform:uppercase;margin-bottom:8px">${t}</div>${Object.entries(o).sort((a, b) => b[1].erc - a[1].erc).map(([k, v]) => `<div class="vs" style="font-size:28px;color:${v.erc >= pf.total.erc ? '#ff9a7a' : 'rgba(255,255,255,.8)'}">${esc(k)} ${pc(v.erc)}</div>`).join('')}</div>`).join('')}</div></div>
      <p class="src">Font: CEO, baròmetres 2026 (REO1167 i REO1169), intenció directa al Parlament; Catalunya fora de la província de Barcelona, ${n0(pf.total.n)} persones que declaren vot. No calibrat amb Roses.</p></div>
    <div class="slide"><h2>Tres tipus de secció: on som forts, on ningú vota i on cal mantenir</h2>
      <div class="row"><div id="scat"></div><div class="side"><p><b style="color:${C}">●</b> Prioritat alta · <b style="color:#e2b23a">●</b> mitjana · <b style="color:#9aa0a8">●</b> manteniment.</p><p>Eix vertical: vot d'ERC-SOM. Eix horitzontal: participació. Mida del punt: abstencionistes.</p></div></div></div>
  </section>

  <section class="ch" id="projeccio"><div class="k">4 · Projecció 2027</div>
    <div class="slide"><h2>Tres capes de feina, sempre separades</h2><div class="layers">${I.capes.map(([b, s, h, t]) => `<div><b>${b}</b><div style="font-size:13px;opacity:.75">${esc(s)}</div><h4>${esc(h)}</h4><p>${esc(t)}</p></div>`).join('')}</div></div>
    <div class="slide"><h2>Pas a pas: del ${pc(SC.pas[0].pct)} de 2023 al ${pc(SC.pct)} de 2027</h2>
      <div class="pas" id="pas">${SC.pas.map((x) => `<div class="st"><div><b>${esc(x.label)}</b><small>${esc(x.txt || '')}</small></div><div class="bar"><i style="width:0" data-w="${x.pct * 100 / 35}"></i></div><div class="v">${pc(x.pct)} <small style="font-weight:600;color:var(--ink3)">${x.seats} reg.</small></div><div class="d">${x.d == null ? '' : sg(x.d)}</div></div>`).join('')}
        <div class="res" style="background:${NAVY}"><b>${mine} regidors</b><span>Ho repetim 5.000 vegades amb els errors reals que el mètode ha comès en el passat: en 8 de cada 10 casos surten entre ${SC.forquilla.replace('–', ' i ')} regidors. ERC-SOM és primera força en el ${SC.probPrimera}% dels escenaris.</span></div></div>
      <p class="src">Vot d'ERC-SOM sobre vots vàlids; barres sobre una escala del 0 al 35%. El 2023 es compara amb els vots repartits en 21 regidors (el ple real era de 17). Les hipòtesis de l'equip són supòsits; el terra i la participació s'estimen amb dades.</p></div>
    <div class="slide"><h2>Les municipals de Roses són les eleccions on menys es vota. Per al 2027: ${TR}</h2>
      ${lines([['M', 'Municipals', C], ['G', 'Generals', NAVY], ['A', 'Parlament', '#9a9ba0'], ['E', 'Europees', '#c9c6be']].map(([k, l, c]) => ({ label: l, color: c, pts: D.participacio[k] || [], dots: k === 'M' || k === 'G' })), { w: 900, h: 300, ymin: 30, ymax: 90, yt: [30, 45, 60, 75, 90], xt: [1995, 2003, 2011, 2019, 2027], xmin: 1994, xmax: 2028, band: { x0: 2026.6, x1: 2027.4, y0: SC.turnout[0], y1: SC.turnout[1], color: C, tip: `<b>Maig 2027</b>: ${TR}` } })}
      <p class="src">Participació municipal sobre el cens municipal. Model T1: 57%. Per cada punt de participació per sobre del previst, ERC guanya uns 0,25 punts.</p></div>
    <div class="slide"><h2>ERC-SOM, ${foto[1] || mine} regidors: primera força en ${TK.primera10} de cada 10 escenaris</h2>
      <div class="row"><div><div style="max-width:560px;margin:0 auto">${hemicycle(SC.ple, 21, { w: 560, majority: 11 })}</div>
        ${table(['Partit', 'Vot', 'Reg.'], Object.entries(SC.ple).sort((a, b) => b[1] - a[1] || (SC.shares[b[0]] - SC.shares[a[0]])).map(([f, r]) => [NM(f), pc(SC.shares[f]), r]))}</div>
      <div><b>Qui pot sumar 11</b>${hbars((SC.coalicions || []).slice(0, 4).map(([t, v], i) => ({ label: t, v, ref: SD.coalicions[i]?.[1], color: t.startsWith('ERC') ? C : '#8b8c90', txt: v + '%' })), { w: 520, rowH: 36, lab: 210, max: 100, fmt: (v) => v + '%', refLabel: 'Només amb dades' })}
        <p class="src">% dels 5.000 escenaris en què cada combinació suma 11 o més. Marca: només amb dades.</p></div></div>
      <p class="src"><b>Marge d'error:</b> model, 8 de cada 10 escenaris: ${SC.forquilla} regidors. Error mitjà amb ERC: 2,5 punts (3,9 a Roses). Només dades: ${pc(SD.pct)}, ${SD.ple[P] || 0} regidors. <b>Hipòtesis:</b> ${esc(SC.afegeix)}.</p></div>
    <div class="slide"><h2>El regidor ${mine + 1} és a uns ${TK.falten} vots: ${n0(Math.round((F.central || 0) / 11))} per secció censal</h2>
      <div class="foto"><div class="a"><b>${esc(foto[0])}</b><h4>El nostre terra</h4><p>${SD.ple[P] || 0} regidors · ${pc(SD.pct)}. Model només amb dades.</p></div>
        <div class="b" style="background:${SAND}"><b>${esc(foto[1])}</b><h4>On som</h4><p>${mine} regidors · ${pc(SC.pct)} · ${n0(SC.vots)} vots. Estimació de l'equip. Coixí: ${n0(SC.coixi)} vots.</p></div>
        <div class="c" style="background:${C}"><b>${esc(foto[2])}</b><h4>El desitjable</h4><p>Falten ${n0(F.central)} vots amb un ${n1(TM).replace(',0', '')}% de participació.</p></div></div>
      ${table(['Participació', `${T0}%`, `${n1(TM).replace(',0', '')}%`, `${T1}%`], [[`Vots que falten per al regidor ${mine + 1}`, n0(F.baixa), n0(F.central), n0(F.alta)], ['Per secció censal (11)', n0(Math.round(F.baixa / 11)), n0(Math.round(F.central / 11)), n0(Math.round(F.alta / 11))]])}</div>
    <div class="slide"><h2>Quatre bosses de vot, de la més segura a la més difícil</h2>
      <div class="bosses">${[[D.bosses.gdp_vots, 'Gent del Poble', "Vots de 2023 que queden lliures. L'equip n'espera una part per a ERC-SOM."], [D.bosses.erc_m23 - D.bosses.erc_29n, 'Vot municipal propi', `ERC-SOM treu ${n0(D.bosses.erc_m23)} vots a les municipals; ERC, ${n0(D.bosses.erc_29n)} al 29N.`], [D.bosses.votants_29n_no_m23, 'Votants del 29N', 'Van votar el 29N però no a les municipals de 2023.'], [D.bosses.abstencio23, 'Abstenció 2023', 'No van votar a les municipals. Inclou molts residents europeus i estacionals.']].map(([v, t, s]) => `<button disabled style="background:${NAVY}"><b style="color:#ff9a7a">${n0(v)}</b><strong>${esc(t)}</strong><span>${esc(s)}</span></button>`).join('')}</div></div>
    <div class="slide"><h2>Quatre seccions concentren la feina: ${prio.filter((p) => p.prioritat === 'Alta').map((p) => p.seccio).join(', ')}</h2>
      <div class="row eq"><div>${map('potencial', prio.filter((p) => p.prioritat === 'Alta').map((p) => p.seccio)).svg}</div><div>${table(['Secció', 'Vots potencials', 'Prioritat'], prio.map((p) => [p.seccio, n0(p.potencial), p.prioritat]))}<p class="src">Vots potencials = abstencionistes de 2023 × vot d'ERC-SOM a la secció + 40% del vot de Gent del Poble. Criteri provisional.</p></div></div></div>
  </section>

  <section class="ch" id="accio"><div class="k">5 · Conclusions</div>
    <div class="slide"><div class="dark" style="background:${NAVY}"><h2 style="color:#fff">Sis idees</h2><div class="concl" style="margin-top:18px">${I.conclusions.map(([b, t]) => `<div><p style="margin:0;color:#fff"><b>${esc(b)}</b> <span style="color:rgba(255,255,255,.75)">${esc(t)}</span></p></div>`).join('')}</div></div></div>
    <div class="slide"><h2>Quatre prioritats per al 2027</h2><p class="lead">Toca una prioritat per veure-la al mapa.</p>
      <div class="row"><div class="prio" id="prio">${I.prioritats.map(([b, t, k], i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><b>${esc(b)}</b><span>${esc(t)}</span></button>`).join('')}</div><div id="m-prio"></div></div></div>
  </section>
  <section class="ch" id="annex"><div class="k">Annex</div>
    <div class="slide"><h2>D'on surten les dades</h2><div class="annex" style="grid-template-columns:1.4fr 1fr">${I.annex.map(([b, t], i) => `<div class="${i ? 'g' : ''}"><p><b>${esc(b)}</b></p><p>${esc(t)}</p></div>`).join('')}</div>
      <div class="dark" style="background:${NAVY};margin-top:16px;padding:18px"><p style="margin:0"><b style="color:#fff">Document estrictament confidencial.</b> ${esc(I.confidencial)}</p></div></div>
  </section>
  <footer class="end" style="background:${NAVY}"><div><h2>Gràcies</h2><p>Think O'Clock per a ERC - SOM Roses · Desembre de 2026</p></div><div style="text-align:right"><p style="font:700 22px var(--mono)">THINK | O'CLOCK</p></div></footer>
  <div class="conf">Confidencial${PUB && !PUB.inicial ? ` · escenari actualitzat el ${new Date(PUB.publicat).toLocaleDateString('ca-ES')}` : ''}</div>`;

  document.documentElement.style.setProperty('--c', C); document.documentElement.style.setProperty('--bg', '#FBF7F2');
  const setM = (k) => { const x = map(k); $('#m').innerHTML = x.svg; $('#ml').innerHTML = x.legend; }; setM('erc');
  $('#t-map').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#t-map .on')?.classList.remove('on'); b.classList.add('on'); setM(b.dataset.k); });
  $('#m').addEventListener('mouseover', (e) => { const t = e.target.closest('path[data-s]'); if (!t) return; const s = t.dataset.s, x = S[s];
    $('#md').innerHTML = `<h4>Secció ${s}</h4><div class="m">cens ${n0(x.cens)} · participació 2023 ${pc(x.part)}</div>${hbars([['ERC', x.erc], ['PSC', x.psc], ['JUN', x.jun], ['LLI', x.lli], ['GDP', x.gdp], ['VOX', x.vox], ['PP', x.pp]].map(([f, v]) => ({ label: NM(f), v, color: col(f) })), { w: 420, rowH: 24, lab: 120, max: 35 })}<p class="src">Municipals 2023. ERC-SOM supera les generals en <b>${sg(x.var)} punts</b>. Dreta al Parlament 2024: ${pc(x.dreta)}.</p>`; });
  // dispersió de seccions
  { const w = 560, h = 320, X = (v) => 40 + (w - 60) * (v - 20) / 45, Y = (v) => h - 30 - (h - 50) * (v - 15) / 15; let o = '';
    [20, 30, 40, 50, 60].forEach((t) => o += `<line x1="${X(t)}" x2="${X(t)}" y1="10" y2="${h - 30}" class="gr"/><text x="${X(t)}" y="${h - 12}" text-anchor="middle" class="ax">${t}%</text>`);
    [15, 20, 25, 30].forEach((t) => o += `<line x1="40" x2="${w - 20}" y1="${Y(t)}" y2="${Y(t)}" class="gr"/><text x="34" y="${Y(t) + 4}" text-anchor="end" class="ax">${t}%</text>`);
    ids.forEach((s) => { const x = S[s], c = x.prioritat === 'Alta' ? C : x.prioritat === 'Mitjana' ? '#e2b23a' : '#9aa0a8';
      o += `<circle cx="${X(x.part)}" cy="${Y(x.erc)}" r="${6 + x.abst / 90}" fill="${c}" fill-opacity=".8" stroke="#fff" stroke-width="2" data-tip="<b>${s}</b> · ERC-SOM ${pc(x.erc)} · participació ${pc(x.part)}<br>${n0(x.abst)} abstencionistes · prioritat ${esc(x.prioritat || '')}"/><text x="${X(x.part)}" y="${Y(x.erc) - 10 - x.abst / 90}" text-anchor="middle" class="ax">${s}</text>`; });
    $('#scat').innerHTML = `<svg viewBox="0 0 ${w} ${h}">${o}</svg>`; }
  const setP = (i) => { const k = I.prioritats[i][2]; $('#m-prio').innerHTML = k ? map(k).svg + `<p class="src">${esc(LAY[k][0])}.</p>` : `<div class="dark" style="background:${NAVY}"><p style="margin:0">${esc(I.prioritats[i][1])}</p></div>`; };
  setP(0); $('#prio').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#prio .on')?.classList.remove('on'); b.classList.add('on'); setP(+b.dataset.i); });
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) return; [...en.target.querySelectorAll('.st')].forEach((st, i) => setTimeout(() => { st.classList.add('in'); const b = st.querySelector('i'); b.style.width = Math.min(100, b.dataset.w) + '%'; }, i * 300)); io.unobserve(en.target); }), { threshold: .2 });
  io.observe($('#pas'));
  const secs = chapters.map(([id]) => document.getElementById(id));
  addEventListener('scroll', () => { let cur = secs[0].id; secs.forEach((s) => { if (s.getBoundingClientRect().top < 120) cur = s.id; }); document.querySelectorAll('.nav a[href^="#"]').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur)); }, { passive: true });
}
