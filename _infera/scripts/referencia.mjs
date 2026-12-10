// Desa a cada fitxa (privat/<slug>/model.json) els valors de la simulació oficial de l'informe definitiu,
// lligats a la firma de les hipòtesis validades: «on som» (totes les validades) i «terra» (només criteris del terra).
import fs from 'node:fs'; import path from 'node:path';
import { firma } from '../src/engine.js';
const root = process.env.INFERA || path.join(path.dirname(new URL(import.meta.url).pathname), '..');
import REF from '../privat/referencies.mjs'; // valors oficials (privat)
for (const [slug, r] of Object.entries(REF)) {
  const p = path.join(root, 'privat', slug, 'model.json'), F = JSON.parse(fs.readFileSync(p, 'utf8'));
  const terra = F.hipotesis.map((h) => ({ ...h, actiu: !!h.terra }));
  F.referencia = [{ nom: 'on som (informe definitiu)', onsom: true, firma: firma(F.hipotesis), valors: r.onsom }, { nom: 'terra (informe definitiu)', firma: firma(terra), valors: r.terra }];
  fs.writeFileSync(p, JSON.stringify(F, null, 1)); console.log(slug, 'referència desada');
}
