// Recol·lector 29N: llegeix l'escrutini provisional públic del Ministeri de l'Interior per als municipis de
// municipis.json i escriu dades29n/<slug>.json (un sol commit per lectura, només si hi ha canvis).
// S'executa al runner d'Espanya (el Ministeri bloqueja els servidors de fora). No fa servir git: escriu amb l'API de
// GitHub i el GITHUB_TOKEN de l'Action. L'estat (última lectura, errors) va a la branca estat-29n per no
// provocar publicacions de Pages a cada lectura.
//
// Variables: GITHUB_TOKEN, GITHUB_REPOSITORY, FINS_A (HH:MM hora de Madrid, per defecte 01:15), INICI (HH:MM, per defecte 19:45),
//            CADA (segons, per defecte 120), RUN_URL, MIR_BASES (bases separades per comes), API (per a proves), UNA_VEGADA=1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CFG = JSON.parse(fs.readFileSync(path.join(HERE, '../municipis.json'), 'utf8'));
const CAT = JSON.parse(fs.readFileSync(path.join(HERE, 'candidatures-congres-2026.json'), 'utf8'));
const REPO = process.env.GITHUB_REPOSITORY || 'jordicrisol/thinkoclock-web';
const API = process.env.API || 'https://api.github.com';
const TOKEN = process.env.GITHUB_TOKEN;
const BASES = (process.env.MIR_BASES || 'https://resultados.29neleccionesgenerales.es/,https://resultados.29neleccionesgenerales.com/').split(',');
const CADA = +(process.env.CADA || 120) * 1000;
const ESTAT_BRANCH = 'estat-29n';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleTimeString('ca-ES', { timeZone: 'Europe/Madrid' }), ...a);

/* ---------- hora de Madrid ---------- */
function madridParts(d = new Date()) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
}
/** Instant de l'hora HH:MM de Madrid per a la nit electoral en curs (les hores abans de les 12 són del dia següent). */
function nightTime(hhmm, ref = new Date()) {
  const [h, m] = hhmm.split(':').map(Number);
  const now = madridParts(ref);
  // data base de la nit: si ara és de matinada (<12h), la nit va començar ahir
  const base = new Date(Date.UTC(now.y, now.mo - 1, now.d));
  if (now.h < 12) base.setUTCDate(base.getUTCDate() - 1);
  if (h < 12) base.setUTCDate(base.getUTCDate() + 1);
  // Madrid a l'hivern = UTC+1 (el 29N no hi ha canvi d'hora)
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), h - 1, m));
}

/* ---------- Ministeri ---------- */
const scopeId = (c, l) => Number(String(c) + l).toString(16).padStart(24, '0');
const n = (x) => (x == null ? 0 : typeof x === 'number' ? x : typeof x === 'object' ? n(x.pro != null ? x.pro : x.def) : +String(x).replace(',', '.') || 0);
const HDR = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', Accept: 'application/json, text/plain, */*', 'Accept-Language': 'es-ES,es;q=0.9', 'Cache-Control': 'no-cache' };
/* El 29/11 a les 21:00 el Ministeri va activar una protecció anti-robots (AWS WAF: HTTP 202 buit).
   Quan passa, es llegeix a través d'un navegador real del runner (Edge o Chrome) que resol la comprovació
   i fa les peticions des de la mateixa web de resultats. */
let useBrowser = !!process.env.MIR_NAVEGADOR, browser = null, page = null, visible = !!process.env.MIR_VISIBLE, browserFails = 0;
const EXES = [process.env.MIR_EXE, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome'].filter(Boolean);
let apiPage = null;
function withTimeout(p, ms, what) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`temps esgotat (${what})`)), ms))]); }
async function openBrowser() {
  if (browser) { try { await withTimeout(browser.close(), 10000, 'tancar navegador'); } catch {} }
  browser = page = apiPage = null;
  const pp = (await import('puppeteer-core')).default;
  const exe = EXES.find((e) => fs.existsSync(e)); if (!exe) throw new Error('no trobo Edge ni Chrome al runner');
  browser = await pp.launch({ executablePath: exe, headless: visible ? false : 'new', defaultViewport: { width: 1280, height: 900 }, protocolTimeout: 60000,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-blink-features=AutomationControlled', '--window-size=1280,900'] });
  const ua = HDR['User-Agent'].replace('Chrome/131.0', 'Chrome/131.0.0.0') + ' Edg/131.0.0.0';
  page = await browser.newPage(); await page.setUserAgent(ua);
  await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'webdriver', { get: () => undefined }); });
  await solve();
  apiPage = await browser.newPage(); await apiPage.setUserAgent(ua); await apiPage.setCacheEnabled(false);
  log(`navegador obert (${visible ? 'visible' : 'ocult'}): ${exe}`);
}
/** Carrega la web de resultats perquè el navegador resolgui la comprovació anti-robots (galeta compartida). */
async function solve() { try { await page.goto(BASES[0], { waitUntil: 'networkidle2', timeout: 45000 }); } catch {} await sleep(4000); }
async function mirBrowser(pathname) {
  for (let i = 0; i < 3; i++) {
    let r;
    try {
      if (!apiPage) await withTimeout(openBrowser(), 90000, 'obrir navegador');
      // petició directa a l'adreça de dades en una pestanya pròpia (la web de resultats pot recarregar-se sola)
      const resp = await apiPage.goto(BASES[0] + pathname, { waitUntil: 'domcontentloaded', timeout: 25000 });
      r = { s: resp ? resp.status() : 0, t: resp ? await withTimeout(resp.text(), 15000, 'llegir resposta') : '' };
    } catch (e) { r = { s: 0, t: '', e: e.message }; }
    if (r.s === 200 && r.t.trim()) { try { const j = JSON.parse(r.t); browserFails = 0; return j; } catch { /* incompleta */ } }
    log(`navegador: resposta ${r.s} ${r.t.length}B${r.e ? ' ' + r.e : ''}; torno a passar la comprovació`);
    if (r.e && /Target closed|Session closed|detached|Protocol error|temps esgotat \(obrir/.test(r.e)) apiPage = null;
    else { try { await withTimeout(solve(), 60000, 'comprovació'); } catch { apiPage = null; } }
  }
  browserFails++;
  if (browserFails >= 3 && !visible) { visible = true; apiPage = null; log('el navegador ocult no passa la protecció: n\'obro un de visible'); }
  throw new Error('la protecció anti-robots del Ministeri no deixa llegir (navegador)');
}
async function mir(pathname) {
  if (useBrowser) return mirBrowser(pathname);
  let last;
  for (const b of BASES) for (const bust of [false, true]) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const u = b + pathname + (bust ? `?t=${Date.now()}` : '');
      const r = await fetch(u, { headers: { ...HDR, Referer: b }, signal: ctl.signal });
      const txt = await r.text();
      if (r.status === 202 && !txt.trim()) { log('protecció anti-robots detectada (HTTP 202): passo a llegir amb el navegador'); useBrowser = true; return mirBrowser(pathname); }
      if (!r.ok) { last = new Error(`HTTP ${r.status}${/cloudfront|Request blocked/i.test(txt) ? ' (bloqueig)' : ''}`); continue; }
      if (!txt.trim()) { last = new Error(`resposta buida del Ministeri (HTTP ${r.status})`); continue; }
      try { return JSON.parse(txt); } catch { last = new Error(`resposta incompleta del Ministeri (${txt.length} bytes)`); continue; }
    } catch (e) { last = e.name === 'AbortError' ? new Error('temps esgotat') : e; } finally { clearTimeout(t); }
  }
  throw last;
}
let catalog = null;
async function partyName(code) {
  if (!catalog) {
    catalog = {};
    try {
      const j = await mir('backend-difu/nomenclator/getPartidosColorAgrup');
      for (const el of j.elecciones || []) if (el.eleccion === 2) for (const [conv, v] of Object.entries(el.convocatoria || {})) if (conv !== '07-23') for (const [c, p] of Object.entries(v.partidos || {})) catalog[c] = [p.siglas, p.nombre];
    } catch (e) { log('catàleg del Ministeri no disponible, faig servir el local:', e.message); }
  }
  return catalog[code] || CAT[code] || [code, code];
}
const RULES = [
  ['PSC', /^PSC|SOCIALISTES|PSOE/i], ['PP', /^PP\b|POPULAR/i], ['VOX', /\bVOX\b/i], ['COM', /COMUNS|SUMAR|FRONT AMPLI|FRENTE AMPLIO/i],
  ['ERC', /^ERC|ESQUERRA/i], ['JUN', /JUNTS|JxCat/i], ['AC', /ALIAN[CÇ]A CATALANA/i], ['CUP', /^CUP\b|UNITAT POPULAR/i],
];
async function mapRow(code, template) {
  const [sig, nom] = await partyName(code), txt = `${sig} ${nom}`;
  if (/ALHORA/i.test(txt)) { const r = template.find((c) => /alhora/i.test(c.nom)); if (r) return r; }
  if (/PACMA|ANIMALISTA/i.test(txt)) { const r = template.find((c) => /pacma/i.test(c.nom)); if (r) return r; }
  for (const [fam, re] of RULES) if (re.test(txt)) { const r = template.find((c) => c.familia === fam); if (r) return r; }
  return template.find((c) => /^altres$/i.test(c.nom)) || template.find((c) => c.familia === 'ALT') || template[template.length - 1];
}
async function readMunicipi(m) {
  const j = await mir(`backend-difu/scope/data/getScopeData/${scopeId(m.ine, 90)}/1/2/1/0`);
  const s = j.scope || j, e = s.escrutinio;
  if (String(s.codigo).padStart(5, '0') !== m.ine) throw new Error(`el Ministeri ha retornat un altre àmbit (${s.codigo})`);
  if (!e) throw new Error('resposta sense escrutini');
  const rows = m.candidatures.map((c) => ({ nom: c.nom, familia: c.familia, vots: 0 }));
  const detall = [];
  for (const p of e.partidos || []) {
    const code = String(p.codigo); if (code === '00') continue;   // candidatures del 2023 que no es presenten
    const v = n(p.votos); const row = await mapRow(code, rows); row.vots += v;
    const [sig] = await partyName(code); detall.push({ codi: code, sigles: sig, vots: v, fila: row.nom });
  }
  const pct = n(e.porcMesasEscrutadas) || (s.numMesas ? (100 * n(e.mesasEscrutadas)) / s.numMesas : 0);
  return {
    envio: n(e.envio), dataMinisteri: n(e.fecha) || (e.fecha && (e.fecha.pro || e.fecha.def)) || null,
    escrutat: Math.round(pct * 100) / 100, mesesEscrutades: n(e.mesasEscrutadas), meses: s.numMesas,
    cens: n(s.censoNoche) || n(s.censoINE), votants: n(e.votosTotales), nuls: n(e.votosNulos), blancs: n(e.votosBlancos),
    vots_candidatures: n(e.votosPartidos), candidatures: rows, detall,
    participacio: n(e.participacion) || null, censEscrutat: n(e.censoNocheEscrutado) || null,
  };
}

/* ---------- GitHub ---------- */
async function gh(p, init = {}) {
  const r = await fetch(API + p, { ...init, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', ...(init.headers || {}) } });
  if (!r.ok) { const e = new Error(`GitHub ${r.status} ${p}: ${(await r.text()).slice(0, 160)}`); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
async function readRepoFile(p, ref = 'main') {
  try { const j = await gh(`/repos/${REPO}/contents/${p}?ref=${ref}`); return { json: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')), sha: j.sha }; }
  catch (e) { if (e.status === 404) return null; throw e; }
}
async function commit(files, message, branch = 'main') {
  for (let i = 0; i < 5; i++) {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${branch}`), base = ref.object.sha;
    const c = await gh(`/repos/${REPO}/git/commits/${base}`);
    const t = await gh(`/repos/${REPO}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: c.tree.sha, tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', content: f.content })) }) });
    const nc = await gh(`/repos/${REPO}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [base] }) });
    try { await gh(`/repos/${REPO}/git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: nc.sha, force: false }) }); return nc.sha; }
    catch (e) { if (e.status !== 422 || i === 4) throw e; await sleep(1500); }
  }
}
async function writeStatus(st) {
  const body = JSON.stringify(st, null, 1) + '\n';
  try {
    const cur = await readRepoFile('estat.json', ESTAT_BRANCH);
    await gh(`/repos/${REPO}/contents/estat.json`, { method: 'PUT', body: JSON.stringify({ message: 'estat recol·lector 29N', content: Buffer.from(body).toString('base64'), branch: ESTAT_BRANCH, ...(cur ? { sha: cur.sha } : {}) }) });
  } catch (e) {
    if (e.status === 404 || e.status === 422) {   // la branca no existeix: es crea des de main
      try { const ref = await gh(`/repos/${REPO}/git/ref/heads/main`); await gh(`/repos/${REPO}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${ESTAT_BRANCH}`, sha: ref.object.sha }) }); return writeStatus(st); }
      catch (e2) { log('no puc crear la branca d\'estat:', e2.message); }
    } else log('no puc desar l\'estat:', e.message);
  }
}

/* ---------- un cicle ---------- */
const sig = (d) => JSON.stringify([d.escrutat, d.cens, d.votants, d.nuls, d.blancs, d.candidatures.map((c) => c.vots)]);
async function cycle(state) {
  const files = [], resum = [], now = new Date().toISOString();
  for (const m of CFG.municipis) {
    const st = (state.perMunicipi[m.slug] = state.perMunicipi[m.slug] || {});
    st.lectura = now;
    try {
      const r = await readMunicipi(m);
      Object.assign(st, { ok: true, error: null, escrutatMinisteri: r.escrutat, envio: r.envio });
      if (!r.mesesEscrutades && !r.votants) { st.aplicat = false; st.motiu = 'el Ministeri encara no ha publicat vots'; continue; }
      const quadra = r.vots_candidatures + r.blancs + r.nuls === r.votants && r.candidatures.reduce((a, c) => a + c.vots, 0) === r.vots_candidatures;
      const cur = (await readRepoFile(`dades29n/${m.slug}.json`))?.json;
      if (cur && cur.mode === 'manual') { st.aplicat = false; st.motiu = 'mode manual: no es sobreescriu'; continue; }
      if (cur && cur.origen === 'automatic' && r.escrutat < (cur.escrutat || 0)) { st.aplicat = false; st.motiu = `el Ministeri dona menys % escrutat (${r.escrutat}) que l'últim desat (${cur.escrutat}); s'ignora`; continue; }
      const d = { municipi: m.nom, slug: m.slug, codiINE: m.ine, eleccio: CFG.eleccio, mode: 'auto', origen: 'automatic', actualitzat: now, versio: (cur?.versio || 0) + 1,
        escrutat: r.escrutat, cens: r.cens, censEscrutat: r.censEscrutat, participacio: r.participacio, votants: r.votants, nuls: r.nuls, blancs: r.blancs, candidatures: r.candidatures, estat: 'provisional',
        ministeri: { envio: r.envio, data: r.dataMinisteri, meses: r.meses, mesesEscrutades: r.mesesEscrutades, quadra, detall: r.detall } };
      if (cur && cur.origen === 'automatic' && sig(cur) === sig(d)) { st.aplicat = false; st.motiu = 'sense canvis'; continue; }
      files.push({ path: `dades29n/${m.slug}.json`, content: JSON.stringify(d, null, 1) + '\n' });
      st.aplicat = true; st.motiu = quadra ? 'desat' : 'desat (avís: els totals del Ministeri no quadren)'; st.desat = now;
      resum.push(`${m.nom} ${String(r.escrutat).replace('.', ',')}%`);
    } catch (e) {
      Object.assign(st, { ok: false, error: e.message, aplicat: false });
      state.errors = [{ at: now, municipi: m.slug, error: e.message }, ...(state.errors || [])].slice(0, 15);
      log('ERROR', m.slug, e.message);
    }
  }
  if (files.length) {
    try { await commit(files, `29N: escrutini automàtic · ${resum.join(' · ')}`); log('desat:', resum.join(' · ')); }
    catch (e) { state.errors = [{ at: now, municipi: '*', error: 'no s\'ha pogut desar: ' + e.message }, ...(state.errors || [])].slice(0, 15); log('ERROR desant', e.message); }
  } else log('cap canvi', CFG.municipis.map((m) => `${m.slug}:${state.perMunicipi[m.slug]?.motiu || state.perMunicipi[m.slug]?.error}`).join(' | '));
  state.ultimaLectura = now;
}

/* ---------- bucle ---------- */
const finsA = nightTime(process.env.FINS_A || '01:15'), inici = nightTime(process.env.INICI || '19:45');
const state = { fase: 'esperant', inici: inici.toISOString(), finsA: finsA.toISOString(), runUrl: process.env.RUN_URL || null, engegat: new Date().toISOString(), ultimaLectura: null, perMunicipi: {}, errors: [] };
log(`Recol·lector 29N: lectures de ${inici.toISOString()} a ${finsA.toISOString()} cada ${CADA / 1000} s`);
if (!process.env.UNA_VEGADA && Date.now() >= finsA.getTime()) { log('Ja ha passat l\'hora final. No faig res.'); process.exit(0); }   // la lectura única no depèn de l'horari
await writeStatus(state);
if (process.env.UNA_VEGADA) { state.fase = 'llegint'; await cycle(state); state.fase = 'prova'; await writeStatus(state); process.exit(0); }
while (Date.now() < inici.getTime()) { await sleep(Math.min(60000, inici.getTime() - Date.now())); }
state.fase = 'llegint';
while (Date.now() < finsA.getTime()) {
  const t0 = Date.now();
  try { await withTimeout(cycle(state), 240000, 'cicle'); } catch (e) { log('ERROR cicle', e.message); state.errors = [{ at: new Date().toISOString(), municipi: '*', error: e.message }, ...(state.errors || [])].slice(0, 15); if (/cicle/.test(e.message)) apiPage = null; }
  state.properaLectura = new Date(t0 + CADA).toISOString();
  await writeStatus(state);
  await sleep(Math.max(5000, t0 + CADA - Date.now()));
}
state.fase = 'aturat'; state.properaLectura = null; await writeStatus(state);
log('Hora final assolida. Recol·lector aturat.');
