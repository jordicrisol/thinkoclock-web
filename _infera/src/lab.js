// Laboratori d'hipòtesis del panell INFERA.
// La fitxa d'hipòtesis de cada municipi es desa xifrada al repositori (infera/dades/<slug>.enc, contrasenya del panell)
// i es publica al client (infera/<slug>/escenari.enc, contrasenya del client). Tot es calcula amb el motor únic (engine.js).
import { escenari, TIPUS, omple } from './engine.js';
import { col, n0, n1, pc, esc, hbars, hemicycle, ramp } from './lib.js';
const REPO = 'jordicrisol/thinkoclock-web';
const $ = (s, r = document) => r.querySelector(s);
const b64 = (u) => { let s = ''; new Uint8Array(u).forEach((c) => (s += String.fromCharCode(c))); return btoa(s); };
const u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf8b64 = (str) => b64(new TextEncoder().encode(str));
async function key(pw, salt, it, use) {
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, [use]);
}
export async function encrypt(obj, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 600000;
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt, it, 'encrypt'), new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, salt: b64(salt), iv: b64(iv), it, ct: b64(ct) };
}
export async function decrypt(E, pw) {
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(E.iv) }, await key(pw, u8(E.salt), E.it, 'decrypt'), u8(E.ct))));
}
async function checkClientPw(slug, pw) {
  const html = await (await fetch(`./${slug}/index.html?t=${Date.now()}`, { cache: 'no-store' })).text();
  const m = html.match(/const D=\{salt:"([^"]+)",iv:"([^"]+)",it:(\d+),ct:"([^"]+)"\}/); if (!m) throw new Error("No trobo l'informe publicat del client");
  await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(m[2]) }, await key(pw, u8(m[1]), +m[3], 'decrypt'), u8(m[4]));
}
async function gh(path, opts = {}) {
  const t = localStorage.getItem('infera-gh'); if (!t) throw new Error("Falta el token de GitHub (camp de sota)");
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, { ...opts, headers: { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json' } });
  if (r.status === 404 && !opts.method) return null;
  if (r.status === 401) { localStorage.removeItem('infera-gh'); throw new Error("El token de GitHub ha caducat o no és vàlid. Crea'n un de nou i enganxa'l al camp «Token de GitHub»."); }
  if (r.status === 403 || (r.status === 404 && opts.method)) throw new Error("El token de GitHub no té permís per escriure a thinkoclock-web (cal «Contents: read and write» en aquest repositori).");
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.json().catch(() => ({}))).message || ''}`);
  return r.json();
}
async function put(path, obj, message) { const cur = await gh(path); return gh(path, { method: 'PUT', body: JSON.stringify({ message, content: utf8b64(JSON.stringify(obj)), ...(cur ? { sha: cur.sha } : {}) }) }); }
const panelPw = () => { try { return sessionStorage.getItem('infera-pw') || localStorage.getItem('infera-pw'); } catch (e) { return null; } };
// Fitxa desada (si n'hi ha) o la de l'informe
export async function loadFitxa(F0) {
  try { const r = await fetch(`dades/${F0.slug}.enc?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return { F: F0, meta: null };
    const J = await decrypt(await r.json(), panelPw()); return { F: { ...F0, hipotesis: J.hipotesis, foto: J.foto || F0.foto }, meta: J };
  } catch (e) { return { F: F0, meta: null }; }
}
const getc = (h) => { const c = h.control?.camp || TIPUS[h.tipus].camp; return c.split('.').reduce((a, k) => a?.[k], h); };
const setc = (h, v) => { const p = (h.control?.camp || TIPUS[h.tipus].camp).split('.'), l = p.pop(); p.reduce((a, k) => a[k], h)[l] = v; };
const fmtv = (x, st) => new Intl.NumberFormat('ca-ES', { maximumFractionDigits: st < 0.1 ? 2 : st < 1 ? 1 : 0 }).format(x);
const TAG = { dada: 'Estimat amb dades', suposit: "Supòsit de l'equip", pendent: 'Pendent de calibrar' };

export function labHTML(m) {
  return `<div class="card c12" id="lab"><h2>Laboratori d'hipòtesis</h2>
    <p class="q" id="lab-st">Carregant la fitxa desada…</p>
    <div class="labg"><div id="lab-ctl"></div><div id="lab-out"></div></div>
    <div class="sec"><h3>Desar i publicar</h3><span class="ln"></span></div>
    <div class="pub">
      <div><label>Fotografia del vot (terra · on som · desitjable)</label><div class="f3">${[0, 1, 2].map((i) => `<input data-foto="${i}">`).join('')}</div></div>
      <div><label>Contrasenya del client <small>(només per publicar; es comprova abans)</small></label><input type="password" id="pw-cli" autocomplete="off"></div>
      <div><label>Token de GitHub <small>(fine-grained, «Contents: read and write» només a thinkoclock-web; es desa en aquest navegador)</small></label><input type="password" id="gh-tok" autocomplete="off" placeholder="${localStorage.getItem('infera-gh') ? 'Desat ✓ (escriu-ne un de nou per canviar-lo)' : 'github_pat_…'}"></div>
      <div class="acts"><button class="btn g" id="save">Desar hipòtesis</button><button class="btn" id="pub">Publicar a l'informe del client</button><button class="btn g" id="reset">Tornar a les de l'informe</button></div>
      <p class="note" id="pub-msg">«Desar» guarda la fitxa al panell (xifrada, amb historial). «Publicar» la desa i, a més, l'envia a l'informe del client, que es recalcula sencer amb el motor. El client no veu res fins que no publiques.</p>
    </div></div>`;
}

export async function wireLab(root, m, F0, B, onChange) {
  const box = $('#lab', root); if (!box) return;
  const ref = escenari(F0, B, { n: 1000 });
  let { F, meta } = await loadFitxa(F0); F = structuredClone(F);
  $('#lab-st', box).innerHTML = meta ? `Fitxa desada el <b>${new Date(meta.desat).toLocaleString('ca-ES')}</b>${meta.publicat ? ` · publicada al client el ${new Date(meta.publicat).toLocaleString('ca-ES')}` : ' · no publicada al client'}. La marca de cada control és el valor de l'informe.` : "Fitxa de l'informe (encara no s'ha desat cap canvi). La marca de cada control és el valor de l'informe.";
  box.querySelectorAll('[data-foto]').forEach((i) => (i.value = (F.foto || [])[+i.dataset.foto] || ''));
  const ctl = () => $('#lab-ctl', box).innerHTML = F.hipotesis.map((h, i) => { const c = h.control, h0 = F0.hipotesis.find((x) => x.id === h.id);
    const head = `<div class="hh"><label class="tg"><input type="checkbox" data-on="${i}" ${h.actiu !== false ? 'checked' : ''}> <b>${esc(h.id)}</b> ${esc(h.nom)}</label><span class="tag ${h.estat}">${TAG[h.estat] || ''}</span></div>`;
    if (!c) return `<div class="ctl">${head}</div>`;
    const v = getc(h), v0 = h0 ? getc(h0) : v, x0 = (v0 - c.min) / (c.max - c.min);
    return `<div class="ctl ${h.actiu === false ? 'off' : ''}">${head}<label><span>${esc(c.etiqueta || '')}</span><b data-out="${i}">${fmtv(v, c.pas)}${c.unitat ? ' ' + c.unitat : ''}</b></label>
      <div class="rng"><input type="range" min="${c.min}" max="${c.max}" step="${c.pas}" value="${v}" data-i="${i}"><i style="left:calc(${x0 * 100}% + ${8 - 16 * x0}px)"></i></div></div>`; }).join('');
  const P = F.partit, out = $('#lab-out', box);
  const draw = () => { const s = escenari(F, B, { n: 1000 }); onChange?.(s, F);
    const d = (a, b) => a === b ? '' : ` <span style="color:${a > b ? 'var(--ok)' : 'var(--warn)'};font-size:.6em">${a > b ? '▲' : '▼'}${Math.abs(a - b)}</span>`;
    out.innerHTML = `<div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      <div class="kpi"><div class="v">${pc(s.pct)}</div><div class="l">vot ${P} · informe ${pc(ref.pct)}</div></div>
      <div class="kpi"><div class="v">${s.ple[P] || 0}${d(s.ple[P] || 0, ref.ple[P] || 0)}</div><div class="l">regidors · forquilla ${s.forquilla}</div></div>
      ${F.kpi === 'primera' ? `<div class="kpi"><div class="v">${s.probPrimera}%</div><div class="l">${P} primera força · informe ${ref.probPrimera}%</div></div>` : F.partitMajoria && F.partitMajoria !== P ? `<div class="kpi"><div class="v">${s.probSegona}%</div><div class="l">${P} segona força · ${F.partitMajoria} majoria ${s.probMajoria}% (informe ${ref.probMajoria}%)</div></div>` : `<div class="kpi"><div class="v">${s.probMajoria}%</div><div class="l">escenaris amb majoria · informe ${ref.probMajoria}%</div></div>`}
      <div class="kpi"><div class="v">${s.falten ? (s.falten.central ? '≈' + n0(s.falten.central) : 'Ja hi és') : '—'}</div><div class="l">vots per al regidor ${F.objectiu === 'seguent' ? 'següent' : F.majoria} · ${s.falten ? n0(s.falten.baixa) + (s.falten.alta ? '–' + n0(s.falten.alta) : ' · amb participació alta, ja hi és') : ''}</div></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start"><div>${hemicycle(s.ple, F.regidors, { w: 380, majority: F.majoria })}</div>
      <div>${hbars(s.pas.map((x, i) => ({ label: x.label, v: x.pct, ref: ref.pas.find((r) => r.label === x.label)?.pct, color: i === s.pas.length - 1 ? col(P) : ramp(col(P), .45), txt: pc(x.pct) })), { w: 470, rowH: 28, lab: 210, refLabel: "Informe", max: Math.max(50, ...s.pas.map((x) => x.pct)) })}
      <p class="note">${esc(s.afegeix)}</p></div></div>
      <p class="note">${s.oficial ? `<b>✓ Escenari validat (${s.oficial === 'onsom' ? 'on som' : 'terra'}):</b> les probabilitats i forquilles són les de la simulació oficial de l'informe definitiu.` : F.referencia?.length ? "Escenari modificat: probabilitats i forquilles d'una simulació nova (1.000 escenaris; varien ±1–2 punts entre execucions)." : "Assaig sense informe definitiu: probabilitats i forquilles d'una simulació de 1.000 escenaris (varien ±1–2 punts entre execucions)."}</p>`; };
  let tm; const sched = () => { clearTimeout(tm); tm = setTimeout(draw, 60); };
  ctl(); draw();
  box.addEventListener('input', (e) => { const r = e.target.closest('input[type=range]'); if (!r) return; const h = F.hipotesis[+r.dataset.i]; setc(h, +r.value);
    $(`[data-out="${r.dataset.i}"]`, box).textContent = fmtv(+r.value, h.control.pas) + (h.control.unitat ? ' ' + h.control.unitat : ''); sched(); });
  box.addEventListener('change', (e) => { const c = e.target.closest('input[data-on]'); if (!c) return; F.hipotesis[+c.dataset.on].actiu = c.checked; ctl(); draw(); });
  const msg = $('#pub-msg', box), say = (t, ok) => { msg.innerHTML = t; msg.style.color = ok == null ? '' : ok ? 'var(--ok)' : '#ff9b9b'; };
  const foto = () => [...box.querySelectorAll('[data-foto]')].map((i) => i.value.trim());
  const tok = () => { const t = $('#gh-tok', box).value.trim(); if (t) localStorage.setItem('infera-gh', t); };
  async function save(extra = {}) { tok(); const pw = panelPw(); if (!pw) throw new Error('Torna a entrar al panell per poder desar.');
    const J = { slug: F.slug, hipotesis: F.hipotesis, foto: foto(), desat: new Date().toISOString(), publicat: meta?.publicat || null, ...extra };
    await put(`infera/dades/${F.slug}.enc`, await encrypt(J, pw), `INFERA: hipòtesis de ${m.nom} desades [skip ci]`); meta = J; return J; }
  $('#save', box).addEventListener('click', async () => { try { say('Desant…'); await save(); say('Desat ✓ La fitxa queda guardada (xifrada) amb historial al repositori.', true); } catch (e) { say(esc(e.message), false); } });
  $('#pub', box).addEventListener('click', async () => {
    try { tok(); const pw = $('#pw-cli', box).value; if (!pw) throw new Error('Escriu la contrasenya del client');
      say('Comprovant la contrasenya del client…'); try { await checkClientPw(F.slug, pw); } catch (e) { throw new Error(e.name === 'OperationError' ? 'La contrasenya del client no és correcta.' : e.message); }
      const now = new Date().toISOString(); say('Desant i publicant…');
      await save({ publicat: now });
      await put(`infera/${F.slug}/escenari.enc`, await encrypt({ slug: F.slug, hipotesis: F.hipotesis, foto: foto(), publicat: now }, pw), `INFERA: escenari publicat a l'informe de ${m.nom} [skip ci]`);
      const s = escenari(F, B, { n: 2000 }); say(`Publicat ✓ ${P} ${pc(s.pct)} · ${s.ple[P]} regidors. El client el veurà en un o dos minuts.`, true);
    } catch (e) { say(esc(e.message), false); } });
  $('#reset', box).addEventListener('click', () => { F = structuredClone(F0); box.querySelectorAll('[data-foto]').forEach((i) => (i.value = (F.foto || [])[+i.dataset.foto] || '')); ctl(); draw(); say("Valors de l'informe carregats. Desa o publica per guardar-los."); });
}
