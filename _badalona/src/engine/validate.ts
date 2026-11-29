import { z } from 'zod';

const FAM = z.enum(['ERC', 'PSC', 'PP', 'COM', 'GBE', 'JUN', 'VOX', 'AC', 'CUP', 'CS', 'GER', 'LOC', 'ALT']);
export const CandidateSchema = z.object({ id: z.string(), name: z.string().min(1), family: FAM, votes: z.number().int().min(0) });
export const ResultsFileSchema = z.object({
  election: z.string().optional(),
  status: z.enum(['provisional', 'definitive', 'demo']).optional(),
  scrutinized: z.number().min(0).max(100).optional(),
  census: z.number().int().min(0).optional(),
  blank: z.number().int().min(0),
  null: z.number().int().min(0),
  candidates: z.array(CandidateSchema.omit({ id: true })).min(1),
});
export type ResultsFile = z.infer<typeof ResultsFileSchema>;

export interface Warning { level: 'error' | 'warn'; text: string }

/** Comprovacions de coherència de les dades introduïdes. */
export function checkInput(i: { census?: number; blank: number; null: number; candidates: { name: string; votes: number }[]; scrutinized?: number }): Warning[] {
  const w: Warning[] = [];
  const cand = i.candidates.reduce((a, c) => a + (c.votes || 0), 0);
  const voters = cand + (i.blank || 0) + (i.null || 0);
  if (cand === 0) w.push({ level: 'error', text: 'No hi ha vots a cap candidatura: no es pot calcular cap escenari.' });
  if (i.candidates.some((c) => c.votes < 0 || !Number.isFinite(c.votes))) w.push({ level: 'error', text: 'Hi ha vots negatius o no numèrics.' });
  if (i.census && voters > i.census) w.push({ level: 'error', text: `Els votants (${voters.toLocaleString('ca-ES')}) superen el cens (${i.census.toLocaleString('ca-ES')}).` });
  if (i.census && voters > 0) {
    const t = (100 * voters) / i.census;
    if (t < 40 || t > 85) w.push({ level: 'warn', text: `Participació del ${t.toFixed(1).replace('.', ',')}%: fora del rang habitual de Badalona a les generals (64–76% des del 2011).` });
  }
  if (!i.census) w.push({ level: 'warn', text: 'Sense cens: no es pot calcular la participació.' });
  const names = i.candidates.map((c) => c.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) w.push({ level: 'warn', text: 'Hi ha candidatures amb el mateix nom.' });
  if (i.scrutinized != null && i.scrutinized < 100) w.push({ level: 'warn', text: `Escrutini al ${i.scrutinized}%: els resultats encara poden variar.` });
  return w;
}

/** Llegeix un CSV de dues columnes (candidatura;vots o candidatura,vots) amb files especials cens/blanc/nuls. */
export function parseCsv(text: string): { census?: number; blank: number; null: number; rows: { name: string; votes: number }[] } {
  const out = { census: undefined as number | undefined, blank: 0, null: 0, rows: [] as { name: string; votes: number }[] };
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim(); if (!t) continue;
    const parts = t.split(/[;,\t]/).map((x) => x.trim().replace(/^"|"$/g, ''));
    if (parts.length < 2) continue;
    const n = Number(parts[1].replace(/\./g, '').replace(/\s/g, ''));
    if (!Number.isFinite(n)) continue;
    const k = parts[0].toLowerCase();
    if (k === 'cens' || k === 'census') out.census = n;
    else if (k === 'blanc' || k === 'blank' || k === 'en blanc') out.blank = n;
    else if (k === 'nuls' || k === 'null' || k === 'nul') out.null = n;
    else out.rows.push({ name: parts[0], votes: n });
  }
  return out;
}
