import { FOCUS, RIVAL, GOV, COALITIONS, MAJ, type FamilyId } from '../data/families';
import { project, rankOf, type GeneralInput, type ModelParams, DEFAULT_PARAMS } from './model';
import { mulberry32, gaussian } from './rng';

/**
 * Simulació Monte Carlo (mateixa estructura que VILADECANS 2027, MANRESA 2027 i ROSES 2027, adaptada a ERC Badalona):
 *  - Error d'ERC ~ N(0, σ_ERC), σ_ERC = 2,0 punts (ERC al 7,6% el 2023: la barrera del 5% és a prop).
 *  - Error del PSC = −0,4 · error_ERC + N(0, 2,0): ERC i PSC competeixen pel vot d'esquerra de l'oposició.
 *  - PP: N(0, 4,0). L'efecte Albiol és la principal incertesa (2019: 37,6%; 2023: 55,7%).
 *  - Aliança Catalana: N(0, 1,5) sobre el % fixat (llista nova, sense historial municipal a Badalona).
 *  - Resta: N(0, 0,5 + 0,045 · %), proporcional a la mida de la candidatura.
 *  - Restriccions: un espai per sota del 0,05% desapareix; després es renormalitza al 100% dels vàlids.
 *  - Candidatures sota el 5%: no obtenen escons (barrera aplicada a cada simulació). Ple de 27, majoria 14.
 *  - Llavor configurable: mateixa llavor, mateix resultat.
 */
export interface SimParams { n: number; seed: number; sigmaFocus: number; rivalCorr: number; sigmaRival: number; sigmaGov: number; sigmaAC: number; otherA: number; otherB: number }
export const DEFAULT_SIM: SimParams = { n: 2000, seed: 20261129, sigmaFocus: 2, rivalCorr: -0.4, sigmaRival: 2, sigmaGov: 4, sigmaAC: 1.5, otherA: 0.5, otherB: 0.045 };

export interface SimResult {
  n: number;
  seed: number;
  focusSeatsHist: Record<number, number>;      // nombre de regidors d'ERC → freqüència
  govMajShare: number;                         // % d'escenaris amb majoria absoluta del PP (≥ 14)
  altShare: number;                            // % d'escenaris amb una majoria sense el PP que inclou ERC (Albiol perd l'alcaldia)
  barrierShare: number;                        // % d'escenaris amb ERC per sota del 5% (sense regidors)
  secondShare: number;                         // % d'escenaris amb ERC segona força (primera de l'oposició)
  aheadRivalShare: number;                     // % d'escenaris amb ERC per davant del PSC
  coalitions: Record<string, number>;          // % d'escenaris en què cada coalició suma 14 o més
  coalitionForks: Record<string, [number, number]>; // forquilla (p10–p90) dels regidors de cada coalició
  forks: Partial<Record<FamilyId, { seats: [number, number]; share: [number, number]; median: number }>>;
}

const q = (a: number[], x: number) => { const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(x * b.length))]; };
const FAMS: FamilyId[] = ['ERC', 'PSC', 'PP', 'COM', 'GBE', 'JUN', 'VOX', 'AC', 'CUP', 'CS'];
export const sumSeats = (seats: Record<string, number>, members: FamilyId[]) => members.reduce((a, f) => a + (seats[f] ?? 0), 0);
/** Majoria alternativa amb ERC: alguna coalició de referència amb ERC (i sense PP) arriba a 14. */
export const altMajority = (seats: Record<string, number>) => COALITIONS.filter((c) => c.withFocus && !c.members.includes(GOV)).some((c) => sumSeats(seats, c.members) >= MAJ);

export function simulate(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, sp: SimParams = DEFAULT_SIM): SimResult {
  const rand = mulberry32(sp.seed);
  const S: Record<string, number[]> = {}, P: Record<string, number[]> = {}, hist: Record<number, number> = {}, co: Record<string, number> = {}, CS: Record<string, number[]> = {};
  let gov = 0, alt = 0, bar = 0, second = 0, ahead = 0;
  for (let i = 0; i < sp.n; i++) {
    const e = gaussian(rand) * sp.sigmaFocus;
    const r = project(input, params, (f, v) => (f === FOCUS ? e : f === RIVAL ? sp.rivalCorr * e + gaussian(rand) * sp.sigmaRival : f === GOV ? gaussian(rand) * sp.sigmaGov : f === 'AC' ? gaussian(rand) * sp.sigmaAC : gaussian(rand) * (sp.otherA + sp.otherB * v)));
    for (const f of FAMS) { (S[f] ??= []).push(r.seats[f] ?? 0); (P[f] ??= []).push(r.shares[f] ?? 0); }
    const p = r.seats[FOCUS] ?? 0; hist[p] = (hist[p] ?? 0) + 1;
    if ((r.seats[GOV] ?? 0) >= MAJ) gov++;
    if (altMajority(r.seats)) alt++;
    if (!r.dh.eligible.includes(FOCUS)) bar++;
    const rk = rankOf(r.shares);
    if (rk.rank <= 2) second++;
    if ((r.shares[FOCUS] ?? 0) > (r.shares[RIVAL] ?? 0)) ahead++;
    for (const c of COALITIONS) { const n = sumSeats(r.seats, c.members); (CS[c.id] ??= []).push(n); if (n >= MAJ) co[c.id] = (co[c.id] ?? 0) + 1; }
  }
  const forks: SimResult['forks'] = {};
  for (const f of FAMS) if (P[f].some((x) => x > 0)) forks[f] = { seats: [q(S[f], 0.1), q(S[f], 0.9)], share: [q(P[f], 0.1), q(P[f], 0.9)], median: q(S[f], 0.5) };
  const coalitions = Object.fromEntries(COALITIONS.map((c) => [c.id, (100 * (co[c.id] ?? 0)) / sp.n]));
  const coalitionForks = Object.fromEntries(COALITIONS.map((c) => [c.id, [q(CS[c.id], 0.1), q(CS[c.id], 0.9)] as [number, number]]));
  const pc = (x: number) => (100 * x) / sp.n;
  return { n: sp.n, seed: sp.seed, focusSeatsHist: hist, govMajShare: pc(gov), altShare: pc(alt), barrierShare: pc(bar), secondShare: pc(second), aheadRivalShare: pc(ahead), coalitions, coalitionForks, forks };
}
