// Laboratori d'hipòtesis del panell INFERA: recalcula amb el motor del municipi i publica l'escenari a l'informe del client.
import { scenario, get, set } from './scenario.js';
import { col, n0, n1, pc, sg, esc, hbars, hemicycle, ramp } from './lib.js';
const REPO = 'jordicrisol/thinkoclock-web';
const $ = (s, r = document) => r.querySelector(s);
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
const u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(pw, salt, it, use) {
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, [use]);
}
async function encrypt(obj, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 600000;
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt, it, 'encrypt'), new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, salt: b64(salt), iv: b64(iv), it, ct: b64(ct) };
}
// Comprova la contrasenya del client contra la pàgina xifrada publicada
async function checkClientPw(slug, pw) {
  const html = await (await fetch(`./${slug}/index.html?t=${Date.now()}`, { cache: 'no-store' })).text();
  const m = html.match(/const D=\{salt:"([^"]+)",iv:"([^"]+)",it:(\d+),ct:"([^"]+)"\}/); if (!m) throw new Error("No trobo l'informe publicat del client");
  await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(m[2]) }, await key(pw, u8(m[1]), +m[3], 'decrypt'), u8(m[4]));
}
async function gh(path, opts = {}) {
  const t = localStorage.getItem('infera-gh'); if (!t) throw new Error('Falta el token de GitHub');
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, { ...opts, headers: { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json', ...(opts.headers || {}) } });
  if (r.status === 404 && !opts.method) return null;
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.json().catch(() => ({}))).message || ''}`);
  return r.json();
}

export function labHTML(m, M) {
  const v = M.validated();
  return `<div class="card c12" id="lab"><h2>Laboratori d'hipòtesis</h2>
    <p class="q">Mou les hipòtesis i el motor del simulador ho recalcula a l'instant (1.000 simulacions; en publicar, 5.000). La marca blanca de cada control és el valor validat a l'informe.</p>
    <div class="labg"><div>
      ${M.controls.map(([k, t, mn, mx, st, un, id]) => { const val = get(v, k); return `<div class="ctl"><label><span>${esc(t)}</span><b data-out="${k}">${n2v(val, st)}${un ? ' ' + un : ''}</b></label>
        <div class="rng"><input type="range" min="${mn}" max="${mx}" step="${st}" value="${val}" data-k="${k}" data-u="${un}" data-st="${st}"><i style="left:calc(${(val - mn) / (mx - mn) * 100}% + ${8 - 16 * (val - mn) / (mx - mn)}px)"></i></div></div>`; }).join('')}
      <div class="chips" style="margin-top:12px"><button class="chip on" data-p="validat">Validades a l'informe</button><button class="chip" data-p="model">Només dades</button></div>
    </div><div id="lab-out"></div></div>
    <div class="sec"><h3>Publicar a l'informe del client</h3><span class="ln"></span></div>
    <div class="pub">
      <div><label>Fotografia del vot (titulars de l'informe)</label><div class="f3">${['terra', 'onsom', 'desitjable'].map((k) => `<input data-foto="${k}" value="${esc(m.fotografia[k])}" aria-label="${k}">`).join('')}</div></div>
      <div><label>Contrasenya del client <small>(la de l'informe; es comprova abans de publicar)</small></label><input type="password" id="pw-cli" autocomplete="off"></div>
      <div><label>Token de GitHub <small>(fine-grained, «Contents: read and write» només a thinkoclock-web; es desa en aquest navegador)</small></label><input type="password" id="gh-tok" autocomplete="off" placeholder="${localStorage.getItem('infera-gh') ? 'Desat ✓ (escriu-ne un de nou per canviar-lo)' : 'github_pat_…'}"></div>
      <div class="acts"><button class="btn" id="pub">Publicar a l'informe del client</button><button class="btn g" id="unpub">Tornar a l'escenari validat</button></div>
      <p class="note" id="pub-msg">Publicar és sempre un pas teu: el client no veu cap canvi fins que no prems el botó. L'escenari es desa xifrat amb la contrasenya del client i l'informe el carrega en obrir-se (un o dos minuts després).</p>
    </div>
  </div>`;
}
const n2v = (x, st) => { const d = st < 0.1 ? 2 : st < 1 ? 1 : 0; return new Intl.NumberFormat('ca-ES', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(x); };

export function wireLab(root, m, M) {
  const box = $('#lab', root); if (!box) return;
  let params = M.validated(); const ref = scenario(M, M.validated(), { n: 1000 });
  const out = $('#lab-out', box), P = M.partit;
  const draw = () => {
    const s = scenario(M, params, { n: 1000 });
    const d = (a, b) => a === b ? '' : ` <span style="color:${a > b ? 'var(--ok)' : 'var(--warn)'};font-size:.6em">${a > b ? '▲' : '▼'}${Math.abs(a - b)}</span>`;
    out.innerHTML = `<div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      <div class="kpi"><div class="v">${pc(s.pct)}</div><div class="l">vot ${P} · ref. ${pc(ref.pct)}</div></div>
      <div class="kpi"><div class="v">${s.ple[P] || 0}${d(s.ple[P] || 0, ref.ple[P] || 0)}</div><div class="l">regidors · forquilla ${s.forquilla}</div></div>
      ${s.probSegona != null ? `<div class="kpi"><div class="v">${s.probSegona}%</div><div class="l">${P} segona força · PSC majoria ${s.probMajoria}% (ref. ${ref.probMajoria}%)</div></div>` : `<div class="kpi"><div class="v">${s.probMajoria}%</div><div class="l">escenaris amb majoria · ref. ${ref.probMajoria}%</div></div>`}
      <div class="kpi"><div class="v">${s.falten ? (s.falten.central ? '≈' + n0(s.falten.central) : 'Majoria') : '—'}</div><div class="l">vots per al regidor següent · ${s.falten ? n0(s.falten.baixa) + (s.falten.alta ? '–' + n0(s.falten.alta) : ' · amb participació alta, ja hi és') : ''}</div></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start"><div>${hemicycle(s.ple, M.total, { w: 380, majority: M.majoria })}</div>
      <div>${hbars(s.pas.map((x, i) => ({ label: x.label, v: x.pct, ref: ref.pas.find((r) => r.label === x.label)?.pct, color: i === s.pas.length - 1 ? col(P) : ramp(col(P), .45), txt: pc(x.pct) })), { w: 470, rowH: 28, lab: 200, refLabel: 'Validat', max: Math.max(50, ...s.pas.map((x) => x.pct)) })}</div></div>`;
  };
  let tm; const sched = () => { clearTimeout(tm); tm = setTimeout(draw, 60); };
  const sync = () => box.querySelectorAll('input[type=range]').forEach((r) => { r.value = get(params, r.dataset.k); $(`[data-out="${r.dataset.k}"]`, box).textContent = n2v(+r.value, +r.dataset.st) + (r.dataset.u ? ' ' + r.dataset.u : ''); });
  box.addEventListener('input', (e) => { const r = e.target.closest('input[type=range]'); if (!r) return; set(params, r.dataset.k, +r.value); $(`[data-out="${r.dataset.k}"]`, box).textContent = n2v(+r.value, +r.dataset.st) + (r.dataset.u ? ' ' + r.dataset.u : ''); box.querySelector('.chips .on')?.classList.remove('on'); sched(); });
  box.querySelector('.chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; box.querySelector('.chips .on')?.classList.remove('on'); b.classList.add('on');
    params = b.dataset.p === 'model' ? Object.assign(M.modelOnly(), {}) : M.validated(); if (b.dataset.p === 'model' && !M.scenario) { const v = M.validated(); params.hypotheses.turnout = v.hypotheses.turnout; params.hypotheses.turnoutEffect = v.hypotheses.turnoutEffect; } sync(); draw(); });
  draw();
  const msg = $('#pub-msg', box);
  const say = (t, ok) => { msg.innerHTML = t; msg.style.color = ok == null ? '' : ok ? 'var(--ok)' : '#ff9b9b'; };
  async function prep() {
    const t = $('#gh-tok', box).value.trim(); if (t) localStorage.setItem('infera-gh', t);
    const pw = $('#pw-cli', box).value; if (!pw) throw new Error('Escriu la contrasenya del client');
    say('Comprovant la contrasenya del client…'); await checkClientPw(m.slug, pw); return pw;
  }
  $('#pub', box).addEventListener('click', async () => {
    try { const pw = await prep(); say('Calculant 5.000 simulacions…'); await new Promise((r) => setTimeout(r, 30));
      const sc = scenario(M, params, { n: 5000 }); sc.hist = undefined; const foto = [...box.querySelectorAll('[data-foto]')].map((i) => i.value.trim());
      const enc = await encrypt({ slug: m.slug, publicat: new Date().toISOString(), params, sc, foto }, pw);
      const path = `infera/${m.slug}/escenari.enc`, cur = await gh(path);
      const body = { message: `INFERA: escenari publicat a l'informe de ${m.nom} [skip ci]`, content: btoa(JSON.stringify(enc)), ...(cur ? { sha: cur.sha } : {}) };
      await gh(path, { method: 'PUT', body: JSON.stringify(body) });
      say(`Publicat ✓ ${m.partit} ${pc(sc.pct)} · ${sc.ple[m.partit]} regidors · majoria ${sc.probMajoria}%. El client el veurà en un o dos minuts.`, true);
    } catch (e) { say(e.message.includes('OperationError') || e.name === 'OperationError' ? 'La contrasenya del client no és correcta.' : esc(e.message), false); }
  });
  $('#unpub', box).addEventListener('click', async () => {
    try { await prep(); const path = `infera/${m.slug}/escenari.enc`, cur = await gh(path); if (!cur) return say("L'informe ja mostra l'escenari validat.", true);
      await gh(path, { method: 'DELETE', body: JSON.stringify({ message: `INFERA: ${m.nom} torna a l'escenari validat [skip ci]`, sha: cur.sha }) });
      say("Fet ✓ L'informe del client torna a l'escenari validat.", true);
    } catch (e) { say(e.name === 'OperationError' ? 'La contrasenya del client no és correcta.' : esc(e.message), false); }
  });
}
