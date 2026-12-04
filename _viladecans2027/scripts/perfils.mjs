// Recupera les dades internes de l'espai Profiles (private/perfils-29n.json) abans de compilar.
//
// Les dades no són al repositori en clar: només existeixen dins de les pàgines publicades, xifrades amb la contrasenya
// del simulador (AES-256-GCM). Aquest script, si troba la contrasenya a l'entorn (PW o PW_VILADECANS, el secret de
// GitHub), desxifra la pàgina publicada més recent que contingui l'espai Profiles, n'extreu l'objecte de dades i el desa a
// private/ (fora del repositori, .gitignore). Així el flux «Simuladors · publicar» de GitHub torna a publicar Profiles
// sense que ningú hagi de tenir el fitxer en local.
//
// Fonts, en ordre: 1) la pàgina publicada actual (../viladecans2027/index.html); 2) la còpia de la pàgina del 02/12/2026
// (recuperacio/), la darrera compilada amb el fitxer original. Si la contrasenya canvia, cal publicar una vegada amb la
// contrasenya antiga abans de canviar-la (o conservar el fitxer en local).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto as c } from 'node:crypto';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const OUT = path.join(ROOT, 'private', 'perfils-29n.json');
const SOURCES = [path.join(ROOT, '..', 'viladecans2027', 'index.html'), path.join(ROOT, 'recuperacio', 'pagina-2026-12-02.html')];

async function decrypt(page, pw) {
  const m = page.match(/const D=\{salt:"([^"]+)",iv:"([^"]+)",it:(\d+),ct:"([^"]+)"\}/);
  if (!m) return null;
  const u = (b) => Uint8Array.from(Buffer.from(b, 'base64'));
  const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt: u(m[1]), iterations: +m[3], hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { return new TextDecoder().decode(await c.subtle.decrypt({ name: 'AES-GCM', iv: u(m[2]) }, key, u(m[4]))); } catch { return null; }
}

/** Vite incrusta el JSON com a constants consecutives: …,a="…",b=[…],…,X={versio:a,font:b,seccions:c,…}.
 *  Es localitza l'objecte (claus versio i seccions), es pren el tros des de la primera de les seves constants fins a
 *  l'objecte i s'avalua en un context aïllat (només conté literals). */
export function extract(html) {
  const re = /([\w$]+)=\{((?:[\w$]+:[\w$]+,?)+)\}/g;
  let m;
  while ((m = re.exec(html))) {
    const pairs = Object.fromEntries(m[2].split(',').filter(Boolean).map((kv) => kv.split(':')));
    if (!pairs.versio || !pairs.seccions || !pairs.municipi) continue;
    const vars = Object.values(pairs);
    const starts = vars.map((v) => { const r = new RegExp('[,;\\s{(]' + v.replace(/\$/g, '\\$') + '='); const sub = html.slice(Math.max(0, m.index - 3_000_000), m.index); let last = -1, mm; const g = new RegExp(r.source, 'g'); while ((mm = g.exec(sub))) last = mm.index; return last < 0 ? -1 : Math.max(0, m.index - 3_000_000) + last + 1; });
    if (starts.some((x) => x < 0)) continue;
    const code = 'const ' + html.slice(Math.min(...starts), m.index + m[0].length) + ';' + m[1];
    try {
      const doc = vm.runInNewContext(code, Object.create(null), { timeout: 2000 });
      if (doc && Array.isArray(doc.seccions) && doc.seccions.length) return JSON.parse(JSON.stringify(doc));
    } catch { /* no és l'objecte bo: continua */ }
  }
  return null;
}

const main = async () => {
  if (fs.existsSync(OUT)) { console.log('perfils: private/perfils-29n.json ja hi és'); return; }
  const pw = process.env.PW || process.env.PW_VILADECANS;
  if (!pw) { console.log('perfils: sense contrasenya a l\'entorn; Profiles es compilarà sense dades'); return; }
  for (const src of SOURCES) {
    if (!fs.existsSync(src)) continue;
    const html = await decrypt(fs.readFileSync(src, 'utf8'), pw);
    if (!html) { console.log(`perfils: no es pot desxifrar ${path.basename(path.dirname(src))}/${path.basename(src)}`); continue; }
    const doc = extract(html);
    if (!doc) { console.log(`perfils: ${path.basename(src)} no conté l'espai Profiles`); continue; }
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(doc));
    console.log(`perfils: recuperat de ${path.basename(src)} (${doc.seccions.length} seccions, versió ${doc.versio})`);
    return;
  }
  console.log('perfils: cap font conté les dades; Profiles es compilarà sense dades');
};
if (process.argv[1] && process.argv[1].endsWith('perfils.mjs')) main();
