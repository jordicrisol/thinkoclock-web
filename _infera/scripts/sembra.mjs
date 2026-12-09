// Crea (o reinicia) la fitxa d'hipòtesis desada de cada municipi: infera/dades/<slug>.enc, xifrada amb PW_INFERA.
// Ús: PW_INFERA=... node scripts/sembra.mjs [slug ...]   (només cal la primera vegada; després es desa des del panell)
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as c } from 'node:crypto';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), pw = process.env.PW_INFERA; if (!pw) throw Error('Falta PW_INFERA');
const want = process.argv.slice(2), b64 = (u) => Buffer.from(u).toString('base64');
for (const slug of fs.readdirSync(path.join(root, 'privat')).filter((d) => fs.existsSync(path.join(root, 'privat', d, 'model.json')))) {
  if (want.length && !want.includes(slug)) continue;
  const F = JSON.parse(fs.readFileSync(path.join(root, 'privat', slug, 'model.json'), 'utf8'));
  const J = { slug, hipotesis: F.hipotesis, foto: F.foto, desat: new Date().toISOString(), publicat: null, origen: "fitxa de l'informe definitiu" };
  const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), it = 600000;
  const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const k = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(J)));
  const out = path.join(root, '..', 'infera', 'dades', `${slug}.enc`); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), it, ct: b64(ct) })); console.log('fitxa', out);
}
