import { SEATS } from "../data/families";
/**
 * Repartiment D'Hondt (LOREG art. 180) amb barrera del 5% (art. 180.a).
 * - La barrera es calcula sobre els vots VÀLIDS: vots a candidatures + vots en blanc. El vot nul no hi compta.
 * - Desempat (art. 163.1.c): si dos quocients són iguals, l'escó és per a la candidatura amb més vots totals.
 *   Si també empaten en vots, la llei preveu sorteig; aquí es resol per ordre alfabètic de l'identificador
 *   (criteri determinista i documentat, perquè els càlculs siguin reproduïbles).
 */
export interface DhondtEntry { id: string; votes: number }
export interface Quotient { id: string; divisor: number; value: number; rank: number; elected: boolean }
export interface DhondtResult {
  seats: Record<string, number>;
  eligible: string[];
  excluded: string[];
  threshold: number;        // vots necessaris per superar la barrera
  validVotes: number;
  quotients: Quotient[];    // ordenats de més gran a més petit (elegits + primers no elegits)
  lastElected?: Quotient;
  firstOut?: Quotient;
}

export function dhondt(entries: DhondtEntry[], blank: number, seats = SEATS, thresholdPct = 0.05): DhondtResult {
  const valid = entries.reduce((a, e) => a + Math.max(0, e.votes), 0) + Math.max(0, blank);
  const threshold = valid * thresholdPct;
  const eligible = entries.filter((e) => e.votes > 0 && e.votes >= threshold);
  const excluded = entries.filter((e) => !(e.votes > 0 && e.votes >= threshold)).map((e) => e.id);
  const votesOf = Object.fromEntries(entries.map((e) => [e.id, e.votes]));
  const all: Omit<Quotient, 'rank' | 'elected'>[] = [];
  for (const e of eligible) for (let d = 1; d <= seats + 1; d++) all.push({ id: e.id, divisor: d, value: e.votes / d });
  all.sort((a, b) => b.value - a.value || votesOf[b.id] - votesOf[a.id] || a.id.localeCompare(b.id));
  const quotients: Quotient[] = all.slice(0, seats + 6).map((q, i) => ({ ...q, rank: i + 1, elected: i < seats }));
  const out: Record<string, number> = Object.fromEntries(entries.map((e) => [e.id, 0]));
  for (const q of quotients) if (q.elected) out[q.id]++;
  return {
    seats: out, eligible: eligible.map((e) => e.id), excluded, threshold, validVotes: valid, quotients,
    lastElected: quotients[seats - 1], firstOut: quotients[seats],
  };
}
