// Panell global 29N · Think O'Clock. Només resultats públics. Cap contrasenya ni token al codi.
import CFG from '../../municipis.json';
import { MOTORS } from './motors';
import { makePdf, sharePdf } from './pdf';

declare const __API__: string;
const API = __API__ || 'https://api.github.com';
const REPO = 'jordicrisol/thinkoclock-web';
const BRANCH = 'main';
const TK = 'panell29n.token', LOCAL = 'dades29n.local';

interface Cand { nom: string; familia: string; vots: number }
interface Dades {
  municipi: string; slug: string; codiINE: string; eleccio: string; origen: 'cap' | 'manual' | 'automatic';
  actualitzat: string | null; versio: number; escrutat: number; cens: number | null; votants: number; nuls: number; blancs: number;
  candidatures: Cand[]; estat?: string; mode?: 'auto' | 'manual'; participacio?: number | null; censEscrutat?: number | null;
}
type Mun = (typeof CFG.municipis)[number];
const MUNS: Mun[] = [...CFG.municipis].sort((a, b) => a.nom.localeCompare(b.nom, 'ca'));

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const fmt = (n: number | null | undefined) => (n == null || isNaN(n as number) ? '–' : Math.round(n).toLocaleString('ca-ES'));
const pc = (n: number | null | undefined, d = 1) => (n == null || !isFinite(n) ? '–' : n.toLocaleString('ca-ES', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %');
const hm = (iso: string | null) => { if (!iso) return '–'; const d = new Date(iso); return d.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }); };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const token = () => { try { return localStorage.getItem(TK) || ''; } catch { return ''; } };

/* ------------------------------------------------------------------ dades */
const cur: Record<string, Dades> = {};
const pub: Record<string, number> = {};   // versió que serveix GitHub Pages (el que llegeixen els simuladors)
let lastRead: string | null = null, readErr = '';
interface Recol { fase: string; inici: string; finsA: string; runUrl?: string; ultimaLectura: string | null; properaLectura?: string | null; perMunicipi: Record<string, { ok: boolean; error?: string | null; escrutatMinisteri?: number; motiu?: string; lectura?: string }>; errors: { at: string; municipi: string; error: string }[] }
let finsSel = '03:00';
let recol: Recol | null = null, recolErr = '', run: { status: string; conclusion: string | null; html_url: string; created_at: string } | null = null;

function localCopies(): Record<string, Dades> { try { return JSON.parse(localStorage.getItem(LOCAL) || '{}') || {}; } catch { return {}; } }
function newest(a: Dades | null, b: Dades | null) { if (!a) return b; if (!b) return a; return String(b.actualitzat || '').localeCompare(String(a.actualitzat || '')) > 0 ? b : a; }

async function gh(path: string, init: RequestInit = {}) {
  const r = await fetch(API + path, { ...init, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) } });
  if (!r.ok) { const t = await r.text().catch(() => ''); const e: any = new Error(`GitHub ${r.status}: ${t.slice(0, 140)}`); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
async function readApi(slug: string, ref = BRANCH): Promise<Dades> {
  const j = await gh(`/repos/${REPO}/contents/dades29n/${slug}.json?ref=${ref}`);
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))));
}
async function readPages(slug: string): Promise<Dades> {
  const r = await fetch(`/dades29n/${slug}.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
}
async function refresh() {
  const loc = localCopies(); let errs: string[] = [];
  await Promise.all(MUNS.map(async (m) => {
    let p: Dades | null = null, a: Dades | null = null;
    try { p = await readPages(m.slug); pub[m.slug] = p.versio; } catch (e) { errs.push(`${m.nom}: ${(e as Error).message}`); }
    if (token()) { try { a = await readApi(m.slug); } catch (e) { errs.push(`${m.nom} (API): ${(e as Error).message}`); } }
    const best = newest(newest(p, a), loc[m.slug] || null);
    if (best) cur[m.slug] = best;
  }));
  readErr = errs.join(' · '); lastRead = new Date().toISOString();
  try {
    if (token()) {
      const j = await gh(`/repos/${REPO}/contents/estat.json?ref=estat-29n`);
      recol = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))));
      try { const r = await gh(`/repos/${REPO}/actions/workflows/recollector-29n.yml/runs?per_page=1`); run = r.workflow_runs?.[0] || null; } catch { run = null; }
    } else {
      const r = await fetch(`https://raw.githubusercontent.com/${REPO}/estat-29n/estat.json?t=${Date.now()}`, { cache: 'no-store' });
      recol = r.ok ? await r.json() : null;
    }
    recolErr = '';
  } catch (e: any) { recolErr = e.status === 404 ? 'encara no s\'ha engegat' : (e as Error).message; }
  renderCards(); renderStatus();
}

/* ------------------------------------------------------------- càlculs */
/** Participació sobre el cens de les meses escrutades (la que dona el Ministeri). Amb dades manuals parcials no se sap: es marca. */
function partic(d: Dades): { v: number | null; nota: string } {
  if (d.participacio) return { v: d.participacio, nota: '' };
  if (d.censEscrutat) return { v: (100 * d.votants) / d.censEscrutat, nota: '' };
  if (!d.cens || !d.votants) return { v: null, nota: '' };
  return { v: (100 * d.votants) / d.cens, nota: (d.escrutat || 0) < 99.5 ? 'sobre el cens total' : '' };
}
function shares(d: Dades) {
  const by: Record<string, number> = {}; let cand = 0;
  for (const c of d.candidatures) { by[c.familia] = (by[c.familia] || 0) + (c.vots || 0); cand += c.vots || 0; }
  const valid = cand + (d.blancs || 0);
  const sh: Record<string, number> = {}; for (const k in by) sh[k] = valid ? (100 * by[k]) / valid : 0;
  return { by, sh, valid, cand };
}
function projection(slug: string, d: Dades) {
  const M = MOTORS[slug]; if (!d || !d.candidatures.some((c) => c.vots > 0)) return null;
  try { return M.project({ census: d.cens || undefined, blank: d.blancs || 0, null: d.nuls || 0, candidates: d.candidatures.map((c, i) => ({ id: `c${i}`, name: c.nom, family: c.familia, votes: c.vots || 0 })) }); }
  catch (e) { console.error(e); return null; }
}

/* ---------------------------------------------------------------- fitxes */
function renderCards() {
  const box = $('#cards'); box.innerHTML = MUNS.map((m) => card(m)).join('');
}
function card(m: Mun) {
  const d = cur[m.slug], M = MOTORS[m.slug];
  if (!d) return `<article class="card"><h3>${m.nom}</h3><p class="mute">Sense lectura del fitxer de dades.</p></article>`;
  const has = d.origen !== 'cap' && d.candidatures.some((c) => c.vots > 0);
  const { by, sh } = shares(d);
  const pp = partic(d), part = pp.v;
  const g = M.g23, part23 = g.census && g.voters ? (100 * g.voters) / g.census : null;
  const fams = Array.from(new Set([...d.candidatures.map((c) => c.familia)]));
  const rows = fams.map((f) => {
    const F = M.families[f] || { short: f, color: '#999' } as any;
    const a = sh[f] ?? 0, b = g.shares[f] ?? 0, dlt = a - b;
    return `<tr><td><i class="sw" style="background:${F.color}"></i>${esc(F.short)}</td><td class="n">${has ? fmt(by[f]) : '–'}</td><td class="n">${has ? pc(a) : '–'}</td><td class="n mute">${pc(b)}</td><td class="n ${dlt >= 0 ? 'up' : 'dn'}">${has ? (dlt >= 0 ? '+' : '') + dlt.toLocaleString('ca-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '–'}</td></tr>`;
  }).join('');
  const p = has ? projection(m.slug, d) : null;
  let seats = '<p class="mute small">Sense dades: no hi ha projecció.</p>';
  if (p) {
    const order = M.seatOrder.filter((f) => p.seats[f]);
    const total = Object.values(p.seats).reduce((a, b) => a + b, 0), maj = Math.floor(total / 2) + 1;
    seats = `<div class="hemi" aria-label="Projecció de regidors">${order.flatMap((f) => Array.from({ length: p.seats[f] }, () => `<span style="background:${(M.families[f] || {} as any).color || '#999'}"></span>`)).join('')}</div>
      <p class="small">${order.map((f) => `<b>${esc((M.families[f] || { short: f } as any).short)}</b> ${p.seats[f]}`).join(' · ')} <span class="mute">· ple de ${total}, majoria ${maj}</span></p>`;
  }
  const badge = d.origen === 'manual' ? '<b class="tag man">MANUAL</b>' : d.origen === 'automatic' ? '<b class="tag aut">AUTOMÀTIC</b>' : '<b class="tag off">SENSE DADES</b>';
  const pubOk = pub[m.slug] === d.versio;
  const manual = d.mode === 'manual';
  const ministeri = recol?.perMunicipi?.[m.slug];
  const modeBox = `<div class="mode ${manual ? 'm' : 'a'}"><span><b>Mode ${manual ? 'MANUAL' : 'AUTOMÀTIC'}</b> · ${manual ? 'el recol·lector no sobreescriu aquest municipi' : 'el recol·lector hi escriu les dades del Ministeri'}${ministeri ? ` · Ministeri: ${ministeri.ok ? pc(ministeri.escrutatMinisteri, 2) + ' escrutat' : '<span class="warn">error</span>'}` : ''}</span>
    <button class="btn ghost small" data-mode="${m.slug}" data-to="${manual ? 'auto' : 'manual'}">${manual ? 'Tornar a automàtic' : 'Passar a manual'}</button></div>`;
  return `<article class="card" id="card-${m.slug}">
    <header><h3>${m.nom}</h3>${badge}</header>
    <div class="kpi"><div><span class="k">Escrutat</span><b>${has ? pc(d.escrutat, 2) : '–'}</b></div>
      <div><span class="k">Participació</span><b>${has ? pc(part) : '–'}</b><span class="mute small">${has && pp.nota ? pp.nota + ' · ' : ''}23J ${pc(part23)}</span></div>
      <div><span class="k">Actualitzat</span><b>${has ? hm(d.actualitzat) : '–'}</b><span class="small ${pubOk ? 'mute' : 'warn'}">v${d.versio}${has ? (pubOk ? ' · als simuladors' : token() ? ' · publicant-se (1–2 min)…' : ' · només en aquest navegador') : ''}</span></div></div>
    <table><thead><tr><th>Espai</th><th class="n">Vots</th><th class="n">29N</th><th class="n">23J</th><th class="n">Δ pp</th></tr></thead><tbody>${rows}</tbody></table>
    ${modeBox}
    <p class="eb">Projecció de regidors (model del simulador)</p>${seats}
    <div class="cardfoot"><button class="btn solid small" data-pdf="${m.slug}">PDF per enviar</button><a class="small" href="${m.url}" target="_blank" rel="noopener">Obrir el simulador →</a></div>
  </article>`;
}

/* ----------------------------------------------------------------- estat */
function renderStatus() {
  const t = token();
  $('#status').innerHTML = `
    <div><span class="k">Última lectura</span><b>${hm(lastRead)}</b>${readErr ? `<span class="warn small">${esc(readErr)}</span>` : '<span class="mute small">sense errors</span>'}</div>
    ${recolBox()}
    <div><span class="k">Connexió a GitHub</span><b>${t ? 'Token desat' : 'Sense token'}</b><span class="small ${t ? 'mute' : 'warn'}">${t ? 'Desar, canviar de mode i engegar el recol·lector.' : 'Les dades només arriben als simuladors oberts en aquest navegador.'}</span></div>`;
}

function recolBox() {
  const FASE: Record<string, string> = { esperant: 'Engegat, esperant les 19:45', llegint: 'Llegint cada 2 minuts', aturat: 'Aturat (hora final)', prova: 'Prova feta' };
  const errs = (recol?.errors || []).filter((e) => recol?.ultimaLectura && e.at === recol.ultimaLectura);
  const stale = recol?.fase === 'llegint' && recol.ultimaLectura && Date.now() - Date.parse(recol.ultimaLectura) > 6 * 60000;
  const runTxt = run ? ` · Action: ${run.status === 'completed' ? (run.conclusion === 'success' ? 'acabada' : 'acabada amb error') : run.status === 'in_progress' ? 'en marxa' : 'en cua (el runner està encès?)'}` : '';
  return `<div class="wide"><span class="k">Recol·lector automàtic (Ministeri de l'Interior)</span>
    <b>${recol ? FASE[recol.fase] || recol.fase : 'Sense estat'}${stale ? ' <span class="warn">· sense lectures fa més de 6 min</span>' : ''}</b>
    <span class="small ${errs.length || recolErr || stale ? 'warn' : 'mute'}">${recol ? `Última lectura: ${hm(recol.ultimaLectura)}${recol.properaLectura ? ` · propera: ${hm(recol.properaLectura)}` : ''} · fins a les ${hm(recol.finsA)}${runTxt}` : esc(recolErr || '')}</span>
    ${errs.length ? `<span class="small warn">Errors: ${errs.map((e) => `${esc(e.municipi)}: ${esc(e.error)}`).join(' · ')}</span>` : recol?.ultimaLectura ? '<span class="small ok">Última lectura sense errors</span>' : ''}
    <div class="row2"><label class="small" for="finsA">Engegar o allargar fins a</label><select id="finsA">${['01:15', '02:00', '03:00', '04:00', '06:00'].map((h) => `<option${h === finsSel ? ' selected' : ''}>${h}</option>`).join('')}</select>
      <button class="btn ghost small" id="restart">Engega el recol·lector</button></div><span id="restartMsg" class="small"></span></div>`;
}
async function restart() {
  const m = $('#restartMsg');
  if (!token()) { m.innerHTML = '<span class="warn">Cal el token (amb permís Actions: Read and write).</span>'; return; }
  const fins = ($('#finsA') as HTMLSelectElement).value;
  try {
    if (run && (run.status === 'in_progress' || run.status === 'queued') && !confirm(`Ja hi ha un recol·lector ${run.status === 'queued' ? 'en cua' : 'en marxa'}. El nou començarà quan acabi l'actual. Vols posar-lo a la cua igualment?`)) return;
    await gh(`/repos/${REPO}/actions/workflows/recollector-29n.yml/dispatches`, { method: 'POST', body: JSON.stringify({ ref: BRANCH, inputs: { fins_a: fins } }) });
    m.innerHTML = `<span class="ok">Engegat fins a les ${fins}. Apareixerà en marxa en menys d'un minut.</span>`;
  } catch (e: any) { m.innerHTML = `<span class="warn">${e.status === 403 ? 'El token no té permís Actions: Read and write.' : esc(e.message)}</span>`; }
}
async function pdfFor(slug: string) {
  const m = MUNS.find((x) => x.slug === slug)!, d = cur[slug], M = MOTORS[slug]; if (!d) return;
  const { by, sh } = shares(d), g = M.g23;
  const fams = Array.from(new Set(d.candidatures.map((c) => c.familia)));
  const F = (f: string) => M.families[f] || ({ short: f, color: '#999999' } as any);
  const has = d.origen !== 'cap' && d.candidatures.some((c) => c.vots > 0);
  const p = has ? projection(slug, d) : null;
  let seats = null, ple = null, maj = null;
  if (p) { const order = M.seatOrder.filter((f) => p.seats[f]); ple = Object.values(p.seats).reduce((a, b) => a + b, 0); maj = Math.floor(ple / 2) + 1; seats = order.map((f) => ({ short: F(f).short, color: F(f).color, n: p.seats[f] })); }
  const pdf = makePdf({ municipi: m.nom, actualitzat: d.actualitzat, origen: d.origen, escrutat: has ? d.escrutat : null, participacio: has ? partic(d).v : null, participacioNota: partic(d).nota,
    participacio23: g.census && g.voters ? (100 * g.voters) / g.census : null, cens: d.cens, votants: has ? d.votants : null, nuls: has ? d.nuls : null, blancs: has ? d.blancs : null,
    rows: fams.map((f) => ({ short: F(f).short, color: F(f).color, vots: has ? by[f] ?? 0 : null, pct: has ? sh[f] ?? 0 : null, pct23: g.shares[f] ?? 0, dif: has ? (sh[f] ?? 0) - (g.shares[f] ?? 0) : null })),
    seats, ple, majoria: maj, focus: F(M.focus).short });
  await sharePdf(pdf, `${m.nom} · 29N`);
}
async function setMode(slug: string, to: 'auto' | 'manual') {
  if (!token()) { alert('Per canviar el mode cal el token.'); return; }
  try {
    const d = await readApi(slug); d.mode = to;
    await commitFiles([{ path: `dades29n/${slug}.json`, content: JSON.stringify(d, null, 1) + '\n' }], `29N: ${d.municipi} passa a mode ${to === 'auto' ? 'automàtic' : 'manual'}`);
    cur[slug] = d; renderCards();
  } catch (e) { alert('No s\'ha pogut canviar el mode: ' + (e as Error).message); }
}

/* -------------------------------------------------------- entrada manual */
const FIELDS: [string, string][] = [['cens', 'Cens'], ['votants', 'Votants'], ['nuls', 'Nuls'], ['blancs', 'Blancs'], ['escrutat', '% escrutat']];
function renderForm() {
  $('#form').innerHTML = MUNS.map((m) => {
    const d = cur[m.slug];
    const v = (k: keyof Dades) => (d && d.origen !== 'cap' && (d as any)[k] != null && (d as any)[k] !== 0 ? String((d as any)[k]) : '');
    return `<fieldset class="mf" data-mun="${m.slug}"><legend>${m.nom}</legend>
      <label class="inc"><input type="checkbox" data-inc> Desar aquest municipi</label>
      ${FIELDS.map(([k, l]) => `<label class="f"><span>${l}</span><input data-k="${k}" type="number" min="0" ${k === 'escrutat' ? 'max="100" step="0.01" inputmode="decimal"' : 'step="1" inputmode="numeric"'} value="${v(k as keyof Dades)}"></label>`).join('')}
      <p class="eb">Vots per candidatura</p>
      ${m.candidatures.map((c, i) => `<label class="f"><span>${esc(c.nom)}</span><input data-c="${i}" type="number" min="0" step="1" inputmode="numeric" value="${d && d.origen !== 'cap' ? (d.candidatures.find((x) => x.nom === c.nom)?.vots || '') : ''}"></label>`).join('')}
      <div class="sum small" data-sum></div>
      <button type="button" class="btn ghost small" data-fill>Votants = suma</button>
    </fieldset>`;
  }).join('');
  document.querySelectorAll<HTMLFieldSetElement>('.mf').forEach((fs) => {
    fs.addEventListener('input', (e) => { if ((e.target as HTMLElement).matches('input[type=number]')) ($('[data-inc]', fs) as HTMLInputElement).checked = true; check(fs); });
    $('[data-fill]', fs).addEventListener('click', () => { const r = readForm(fs); ($('[data-k=votants]', fs) as HTMLInputElement).value = String(r.sum); ($('[data-inc]', fs) as HTMLInputElement).checked = true; check(fs); });
    check(fs);
  });
}
function num(el: HTMLInputElement | null) { const s = (el?.value || '').trim().replace(',', '.'); return s === '' ? null : Number(s); }
function readForm(fs: HTMLElement) {
  const m = MUNS.find((x) => x.slug === fs.dataset.mun)!;
  const g = (k: string) => num($(`[data-k=${k}]`, fs) as HTMLInputElement);
  const cands = m.candidatures.map((c, i) => ({ nom: c.nom, familia: c.familia, vots: num($(`[data-c="${i}"]`, fs) as HTMLInputElement) ?? 0 }));
  const sum = cands.reduce((a, c) => a + c.vots, 0) + (g('blancs') ?? 0) + (g('nuls') ?? 0);
  return { m, cens: g('cens'), votants: g('votants'), nuls: g('nuls') ?? 0, blancs: g('blancs') ?? 0, escrutat: g('escrutat'), cands, sum };
}
function validate(fs: HTMLElement, prev?: Dades) {
  const r = readForm(fs), e: string[] = [];
  const ints = [r.cens, r.votants, r.nuls, r.blancs, ...r.cands.map((c) => c.vots)];
  if (ints.some((x) => x != null && (!Number.isInteger(x) || x < 0))) e.push('Tots els vots han de ser enters i no negatius.');
  if (r.votants == null || r.votants <= 0) e.push('Falten els votants.');
  if (r.escrutat == null || !(r.escrutat >= 0 && r.escrutat <= 100)) e.push('El % escrutat ha d\'estar entre 0 i 100.');
  if (r.votants != null && r.sum !== r.votants) e.push(`La suma (candidatures + blancs + nuls = ${fmt(r.sum)}) no quadra amb els votants (${fmt(r.votants)}): diferència ${r.sum - r.votants > 0 ? '+' : ''}${fmt(r.sum - r.votants)}.`);
  if (r.cens != null && r.votants != null && r.votants > r.cens) e.push('Hi ha més votants que cens.');
  const p = prev ?? cur[r.m.slug];
  if (p && p.origen !== 'cap' && r.escrutat != null && r.escrutat < (p.escrutat || 0)) e.push(`El % escrutat no pot baixar (ara és ${pc(p.escrutat, 2)}).`);
  return { r, e };
}
function check(fs: HTMLElement) {
  const { r, e } = validate(fs), inc = ($('[data-inc]', fs) as HTMLInputElement).checked;
  const box = $('[data-sum]', fs);
  box.innerHTML = `Suma: <b>${fmt(r.sum)}</b> · votants: <b>${fmt(r.votants)}</b>${r.cens && r.votants ? ` · participació ${pc((100 * r.votants) / r.cens)}` : ''}` + (inc && e.length ? `<ul class="errs">${e.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : inc ? '<span class="ok"> ✓ correcte</span>' : '');
  fs.classList.toggle('bad', inc && e.length > 0); fs.classList.toggle('on', inc);
  return e;
}

async function commitFiles(files: { path: string; content: string }[], message: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    const base = ref.object.sha;
    const commit = await gh(`/repos/${REPO}/git/commits/${base}`);
    const tree = await gh(`/repos/${REPO}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', content: f.content })) }) });
    const c = await gh(`/repos/${REPO}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [base] }) });
    try { await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) }); return c.sha; }
    catch (e: any) { if (e.status !== 422 || attempt === 3) throw e; }
  }
}

async function saveAll() {
  const msg = $('#savemsg'), btn = $<HTMLButtonElement>('#save');
  const sets = Array.from(document.querySelectorAll<HTMLElement>('.mf')).filter((fs) => ($('[data-inc]', fs) as HTMLInputElement).checked);
  if (!sets.length) { msg.innerHTML = '<span class="warn">No hi ha cap municipi marcat per desar.</span>'; return; }
  const bad = sets.filter((fs) => check(fs).length);
  if (bad.length) { msg.innerHTML = `<span class="warn">No s'ha desat res. Revisa: ${bad.map((fs) => MUNS.find((m) => m.slug === fs.dataset.mun)!.nom).join(', ')}.</span>`; bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  btn.disabled = true; msg.textContent = 'Desant…';
  try {
    const now = new Date().toISOString(), out: Dades[] = [];
    for (const fs of sets) {
      const slug = fs.dataset.mun!;
      let prev = cur[slug];
      if (token()) { try { prev = await readApi(slug); } catch { /* es fa servir l'última lectura */ } }
      const { r, e } = validate(fs, prev);
      if (e.length) throw new Error(`${r.m.nom}: ${e.join(' ')}`);
      out.push({ municipi: r.m.nom, slug, codiINE: r.m.ine, eleccio: CFG.eleccio, mode: 'manual', origen: 'manual', actualitzat: now, versio: Math.max(prev?.versio || 0, cur[slug]?.versio || 0) + 1,
        escrutat: r.escrutat!, cens: r.cens, votants: r.votants!, nuls: r.nuls, blancs: r.blancs, candidatures: r.cands, estat: r.escrutat! >= 100 ? 'provisional-100' : 'provisional' });
    }
    // còpia local: els simuladors oberts en aquest navegador l'agafen al minut següent, amb token o sense
    const loc = localCopies(); for (const d of out) loc[d.slug] = d; try { localStorage.setItem(LOCAL, JSON.stringify(loc)); } catch { /* */ }
    for (const d of out) cur[d.slug] = d;
    let where = 'en aquest navegador (sense token: no es comparteix amb altres dispositius)';
    if (token()) {
      await commitFiles(out.map((d) => ({ path: `dades29n/${d.slug}.json`, content: JSON.stringify(d, null, 1) + '\n' })),
        `29N: dades manuals · ${out.map((d) => `${d.municipi} ${String(d.escrutat).replace('.', ',')}%`).join(' · ')}`);
      where = 'a GitHub: tots els simuladors s\'actualitzen en 1–2 minuts';
    }
    msg.innerHTML = `<span class="ok">Desat a les ${hm(now)} (${out.map((d) => d.municipi).join(', ')}) ${where}.</span>`;
    sets.forEach((fs) => { ($('[data-inc]', fs) as HTMLInputElement).checked = false; check(fs); });
    renderCards();
  } catch (e) { msg.innerHTML = `<span class="warn">Error en desar: ${esc((e as Error).message)}. Les dades no s'han publicat; torna-ho a provar.</span>`; }
  finally { btn.disabled = false; }
}

/* --------------------------------------------------------------- token */
function renderToken() {
  const t = token();
  $('#tok').innerHTML = t
    ? `<span class="small">Token desat en aquest navegador (${esc(t.slice(0, 15))}…).</span> <button class="btn ghost small" id="tokTest">Comprovar</button> <button class="btn ghost small" id="tokDel">Esborrar</button> <span id="tokMsg" class="small"></span>`
    : `<label class="small" for="tokIn">Token de GitHub (github_pat_…) per compartir les dades amb tots els dispositius</label><div class="row2"><input id="tokIn" type="password" autocomplete="off" placeholder="github_pat_…"><button class="btn solid small" id="tokSave">Desar token</button></div><span id="tokMsg" class="small"></span>`;
  $('#tokSave')?.addEventListener('click', async () => { const v = ($('#tokIn') as HTMLInputElement).value.trim(); if (!v) return; localStorage.setItem(TK, v); renderToken(); await testToken(); refresh(); });
  $('#tokDel')?.addEventListener('click', () => { localStorage.removeItem(TK); renderToken(); renderStatus(); });
  $('#tokTest')?.addEventListener('click', testToken);
}
async function testToken() {
  const m = $('#tokMsg');
  try { const r = await gh(`/repos/${REPO}`); m.innerHTML = r.permissions?.push ? '<span class="ok">✓ Pot escriure al repositori.</span>' : '<span class="warn">El token no té permís d\'escriptura (Contents: Read and write).</span>'; }
  catch (e) { m.innerHTML = `<span class="warn">${esc((e as Error).message)}</span>`; }
}

/* ---------------------------------------------------------------- inici */
document.body.innerHTML = `
<header class="top"><div class="logo"><b>THINK</b><i></i><span>O'CLOCK</span></div><div><p class="eb">NIT ELECTORAL · GENERALS 29N</p><h1>Panell global de seguiment</h1></div></header>
<section class="status" id="status"></section>
<section><h2>Municipis</h2><div class="cards" id="cards"></div></section>
<section><h2>Entrada manual</h2>
  <p class="small mute">Omple els municipis que vulguis actualitzar (es marquen sols) i prem <b>Desar tot</b>. Abans de desar es comprova que candidatures + blancs + nuls = votants i que el % escrutat no baixa. Font: escrutini provisional públic del Ministeri de l'Interior.</p>
  <div id="tok" class="tok"></div>
  <div class="forms" id="form"></div>
  <div class="savebar"><button class="btn solid" id="save">Desar tot</button> <button class="btn ghost" id="reload">Tornar a carregar les dades desades</button> <span id="savemsg" class="small" role="status"></span></div>
</section>
<footer class="small mute">Només resultats públics del 29N. La projecció fa servir el model per defecte de cada simulador.</footer>`;
renderToken();
document.addEventListener('change', (e) => { const t = e.target as HTMLElement; if (t.id === 'finsA') finsSel = (t as HTMLSelectElement).value; });
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  if (b.id === 'restart') restart();
  if (b.dataset.pdf) pdfFor(b.dataset.pdf);
  if (b.dataset.mode) setMode(b.dataset.mode, b.dataset.to as 'auto' | 'manual');
});
$('#save').addEventListener('click', saveAll);
$('#reload').addEventListener('click', async () => { await refresh(); renderForm(); });
refresh().then(renderForm);
setInterval(refresh, 30000);
