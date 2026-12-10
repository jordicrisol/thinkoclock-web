// Publica a l'informe del client (infera/<slug>/escenari.enc) les hipòtesis de la fitxa model.json, xifrades amb la contrasenya del client,
// i marca la fitxa desada del panell com a publicada. Ús: PW_INFERA=... PW_<SLUG>=... node scripts/publica.mjs <slug>
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as c } from 'node:crypto';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), slug = process.argv[2], b64 = (u) => Buffer.from(u).toString('base64');
const pwC = process.env['PW_' + slug.toUpperCase()], pwI = process.env.PW_INFERA; if (!pwC || !pwI) throw Error('Falten contrasenyes');
const enc = async (J, pw) => { const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), it = 600000;
  const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const k = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  return JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), it, ct: b64(await c.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(J)))) }); };
const F = JSON.parse(fs.readFileSync(path.join(root, 'privat', slug, 'model.json'), 'utf8')), now = new Date().toISOString();
fs.writeFileSync(path.join(root, '..', 'infera', slug, 'escenari.enc'), await enc({ slug, hipotesis: F.hipotesis, foto: F.foto, publicat: now }, pwC));
fs.writeFileSync(path.join(root, '..', 'infera', 'dades', `${slug}.enc`), await enc({ slug, hipotesis: F.hipotesis, foto: F.foto, desat: now, publicat: now, origen: "fitxa de l'informe definitiu" }, pwI));
console.log('publicat', slug);
