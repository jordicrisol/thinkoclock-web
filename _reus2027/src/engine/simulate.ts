import { FOCUS, RIVAL, COALITIONS, MAJ, type FamilyId } from '../data/families';
import { project, leadOverSecond, type GeneralInput, type ModelParams, DEFAULT_PARAMS } from './model';
import { mulberry32, gaussian } from './rng';

/**
 * Simulació Monte Carlo (mateixa estructura que VILADECANS 2027 i MANRESA 2027, adaptada a ERC Reus):
 *  - Error d'ERC ~ N(0, σ_ERC), σ_ERC = 3,0 punts.
 *  - Error del PSC = −0,6 · error_ERC + N(0, 2,0): el PSC és el rival directe per la primera posició (2023: 8 regidors contra 5).
 *  - Aliança Catalana: N(0, 2,5) sobre el % fixat (llista nova, sense historial municipal a Reus).
 *  - Resta: N(0, 0,5 + 0,045 · %), proporcional a la mida de la candidatura.
 *  - Restriccions: un espai per sota del 0,05% desapareix; després es renormalitza al 100% dels vàlids.
 *  - Candidatures sota el 5%: no obtenen escons (barrera aplicada a cada simulació). Ple de 27, majoria 14.
 *  - Llavor configurable: mateixa llavor, mateix resultat.
 */
export interface SimParams { n: number; seed: number; sigmaFocus: number; rivalCorr: number; sigmaRival: number; sigmaAC: number; otherA: number; otherB: number }
export const DEFAULT_SIM: SimParams = { n: 2000, seed: 20261129, sigmaFocus: 3, rivalCorr: -0.6, sigmaRival: 2, sigmaAC: 2.5, otherA: 0.5, otherB: 0.045 };

export interface SimResult {
  n: number;
  seed: number;
  focusSeatsHist: Record<number, number>;      // nombre de regidors d'ERC → freqüència
  firstShare: number;                          // % d'escenaris amb ERC llista més votada
  mayorShare: number;                          // % d'escenaris sense majoria alternativa sense ERC i amb ERC més votada o en una majoria on ERC és la força més gran
  coalitions: Record<string, number>;          // % d'escenaris en què cada coalició suma 14 o més
  coalitionForks: Record<string, [number, number]>; // forquilla (p10–p90) dels regidors de cada coalició
  forks: Partial<Record<FamilyId, { seats: [number, number]; share: [number, number]; median: number }>>;
}

const q = (a: number[], x: number) => { const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(x * b.length))]; };
const FAMS: FamilyId[] = ['ERC', 'JUN', 'PSC', 'ARA', 'AC', 'VOX', 'PP', 'COM', 'CUP', 'CS'];
export const sumSeats = (seats: Record<string, number>, members: FamilyId[]) => members.reduce((a, f) => a + (seats[f] ?? 0), 0);
/** Majoria sense ERC: alguna de les coalicions de referència sense ERC arriba a 14. */
export const altMajority = (seats: Record<string, number>) => COALITIONS.filter((c) => !c.withFocus).some((c) => sumSeats(seats, c.members) >= MAJ);

export function simulate(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, sp: SimParams = DEFAULT_SIM): SimResult {
  const rand = mulberry32(sp.seed);
  const S: Record<string, number[]> = {}, P: Record<string, number[]> = {}, hist: Record<number, number> = {}, co: Record<string, number> = {}, CS: Record<string, number[]> = {};
  let first = 0, mayor = 0;
  for (let i = 0; i < sp.n; i++) {
    const e = gaussian(rand) * sp.sigmaFocus;
    const r = project(input, params, (f, v) => (f === FOCUS ? e : f === RIVAL ? sp.rivalCorr * e + gaussian(rand) * sp.sigmaRival : f === 'AC' ? gaussian(rand) * sp.sigmaAC : gaussian(rand) * (sp.otherA + sp.otherB * v)));
    for (const f of FAMS) { (S[f] ??= []).push(r.seats[f] ?? 0); (P[f] ??= []).push(r.shares[f] ?? 0); }
    const p = r.seats[FOCUS] ?? 0; hist[p] = (hist[p] ?? 0) + 1;
    const isFirst = leadOverSecond(r.shares).lead > 0;
    if (isFirst) first++;
    for (const c of COALITIONS) { const n = sumSeats(r.seats, c.members); (CS[c.id] ??= []).push(n); if (n >= MAJ) co[c.id] = (co[c.id] ?? 0) + 1; }
    if (!altMajority(r.seats) && (isFirst || COALITIONS.some((c) => c.withFocus && sumSeats(r.seats, c.members) >= MAJ && c.members.every((x) => x === FOCUS || (r.seats[x] ?? 0) < p)))) mayor++;
  }
  const forks: SimResult['forks'] = {};
  for (const f of FAMS) if (P[f].some((x) => x > 0)) forks[f] = { seats: [q(S[f], 0.1), q(S[f], 0.9)], share: [q(P[f], 0.1), q(P[f], 0.9)], median: q(S[f], 0.5) };
  const coalitions = Object.fromEntries(COALITIONS.map((c) => [c.id, (100 * (co[c.id] ?? 0)) / sp.n]));
  const coalitionForks = Object.fromEntries(COALITIONS.map((c) => [c.id, [q(CS[c.id], 0.1), q(CS[c.id], 0.9)] as [number, number]]));
  return { n: sp.n, seed: sp.seed, focusSeatsHist: hist, firstShare: (100 * first) / sp.n, mayorShare: (100 * mayor) / sp.n, coalitions, coalitionForks, forks };
}
