import type { FamilyId } from '../data/families';
import { project, type GeneralInput, type ModelParams, DEFAULT_PARAMS } from './model';
import { mulberry32, gaussian } from './rng';

/**
 * Simulació Monte Carlo (paràmetres del briefing original, documentats a docs/METHODOLOGY.md):
 *  - Error del PSC ~ N(0, σ_PSC), σ_PSC = 3,0 punts (Granollers: error < 1 punt a la prova cap enrere amb l'oferta local coneguda; marge ampli).
 *  - Error d'ERC = −0,6 · error_PSC + N(0, 1,5): el model falla en sentit contrari per a tots dos (observat 2019 i 2023).
 *  - Resta: N(0, 0,5 + 0,045 · %), proporcional a la mida de la candidatura.
 *  - Restriccions: un espai que queda per sota del 0,05% desapareix; després es renormalitza al 100% dels vàlids.
 *  - Candidatures sota el 5%: no obtenen escons (barrera aplicada a cada simulació).
 *  - Llavor configurable: mateixa llavor, mateix resultat.
 */
export interface SimParams { n: number; seed: number; sigmaPSC: number; ercCorr: number; sigmaERC: number; otherA: number; otherB: number }
export const DEFAULT_SIM: SimParams = { n: 2000, seed: 20261129, sigmaPSC: 3, ercCorr: -0.6, sigmaERC: 1.5, otherA: 0.5, otherB: 0.045 };

export interface SimResult {
  n: number;
  seed: number;
  pscSeatsHist: Record<number, number>;        // nombre de regidors PSC → freqüència
  majorityShare: number;                        // % d'escenaris simulats amb 13 o més
  forks: Partial<Record<FamilyId, { seats: [number, number]; share: [number, number]; median: number }>>;
}

const q = (a: number[], x: number) => { const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(x * b.length))]; };

export function simulate(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, sp: SimParams = DEFAULT_SIM): SimResult {
  const rand = mulberry32(sp.seed);
  const S: Record<string, number[]> = {}, P: Record<string, number[]> = {}, hist: Record<number, number> = {};
  let maj = 0;
  const fams: FamilyId[] = ['PSC', 'ERC', 'COM', 'PP', 'VOX', 'JUN', 'CS', 'CUP', 'AC', 'PRI'];
  for (let i = 0; i < sp.n; i++) {
    const e = gaussian(rand) * sp.sigmaPSC;
    const r = project(input, params, (f, v) => (f === 'PSC' ? e : f === 'ERC' ? sp.ercCorr * e + gaussian(rand) * sp.sigmaERC : gaussian(rand) * (sp.otherA + sp.otherB * v)));
    for (const f of fams) { (S[f] ??= []).push(r.seats[f] ?? 0); (P[f] ??= []).push(r.shares[f] ?? 0); }
    const p = r.seats.PSC ?? 0; hist[p] = (hist[p] ?? 0) + 1; if (p >= 13) maj++;
  }
  const forks: SimResult['forks'] = {};
  for (const f of fams) if (P[f].some((x) => x > 0)) forks[f] = { seats: [q(S[f], 0.1), q(S[f], 0.9)], share: [q(P[f], 0.1), q(P[f], 0.9)], median: q(S[f], 0.5) };
  return { n: sp.n, seed: sp.seed, pscSeatsHist: hist, majorityShare: (100 * maj) / sp.n, forks };
}
