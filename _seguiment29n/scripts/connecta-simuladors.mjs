// Connecta cada simulador amb el seu fitxer de dades del 29N (dades29n/<municipi>.json).
// Només modifica la pàgina d'accés (la part NO xifrada): abans d'escriure l'aplicació desxifrada, hi afegeix
// <script src="/dades29n/pont.js">. El contingut xifrat (model, dades, contrasenya) queda idèntic, byte per byte.
// També aplica el mateix canvi a scripts/publish.mjs de cada simulador perquè una nova publicació el conservi.
// Idempotent: es pot executar tantes vegades com calgui.  Ús: node _seguiment29n/scripts/connecta-simuladors.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '_seguiment29n/municipis.json'), 'utf8'));
const V = process.env.PONT_V || '1';
const OLD = 'document.open();document.write(html);document.close();';
const MARK = '/*pont29n*/';
let fail = 0;
for (const m of cfg.municipis) {
  for (const [file, label, bs] of [[path.join(ROOT, m.publicat, 'index.html'), 'pàgina', '\\'], [path.join(ROOT, m.font, 'scripts/publish.mjs'), 'publish.mjs', '\\\\']]) {
    // dins de publish.mjs el codi és en una plantilla de JS: cal doblar la barra perquè la pàgina resultant tingui <\/script>
    const tag = `<script src="/dades29n/pont.js?v=${V}" data-mun="${m.slug}" data-key="${m.clauLocal}"><${bs}/script>`;
    const NEW = `${MARK}document.open();document.write(html.replace(/<head[^>]*>/i,function(h){return h+'${tag}'}));document.close();`;
    let s = fs.readFileSync(file, 'utf8');
    const before = s;
    if (s.includes(MARK)) s = s.replace(/\/\*pont29n\*\/document\.open\(\);document\.write\(.*?\);document\.close\(\);/, NEW.replace(/\$/g, '$$$$'));
    else if (s.includes(OLD)) s = s.replace(OLD, NEW);
    else { console.error(`ERROR ${m.slug} ${label}: no trobo el punt d'injecció`); fail++; continue; }
    if (s !== before) fs.writeFileSync(file, s);
    console.log(`${m.slug.padEnd(11)} ${label.padEnd(11)} ${s !== before ? 'actualitzat' : 'ja connectat'}`);
  }
}
process.exit(fail ? 1 : 0);
