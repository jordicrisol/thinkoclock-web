// Torna un o més municipis a «sense dades» (després d'una prova). Els simuladors i el panell ho recullen al minut següent.
// Ús: node _seguiment29n/scripts/reinicia.mjs [slug ...]   (sense arguments: tots)
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '_seguiment29n/municipis.json'), 'utf8'));
const pick = process.argv.slice(2), now = new Date().toISOString();
for (const m of cfg.municipis.filter((m) => !pick.length || pick.includes(m.slug))) {
  const f = path.join(ROOT, 'dades29n', m.slug + '.json'), old = JSON.parse(fs.readFileSync(f, 'utf8'));
  const d = { municipi: m.nom, slug: m.slug, codiINE: m.ine, eleccio: cfg.eleccio, origen: 'cap', actualitzat: now, versio: (old.versio || 0) + 1,
    escrutat: 0, cens: null, votants: 0, nuls: 0, blancs: 0, candidatures: m.candidatures.map((c) => ({ nom: c.nom, familia: c.familia, vots: 0 })) };
  fs.writeFileSync(f, JSON.stringify(d, null, 1) + '\n'); console.log('reiniciat', m.slug, 'v' + d.versio);
}
