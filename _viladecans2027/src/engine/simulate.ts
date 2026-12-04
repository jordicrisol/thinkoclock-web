import type { FamilyId } from '../data/families';
import { project, mobilise, type GeneralInput, type ModelParams, DEFAULT_PARAMS } from './model';
import { dhondt } from './dhondt';
import { mulberry32 } from './rng';
import MOTOR from '../data/motor.json';

/**
 * Simulació v2.0 · bootstrap per blocs dels errors fora de mostra del model (substitueix σ_PSC = 3,5).
 *  - Cada simulació pren el vector d'errors sencer d'un municipi i una municipal del passat (12 municipis, 1995–2023):
 *    es conserva la correlació entre partits.
 *  - Errors estandarditzats z = error / √(p·(100−p)); s'apliquen a la projecció amb la mateixa escala.
 *  - Una família sense valor al bloc pren un error a l'atzar del seu historial (o del global si en té <15).
 *  - Factor d'escala calibrat: els intervals del 80% van cobrir el 80% dels resultats reals a la validació.
 *  - v2.1: cada simulació sorteja una participació uniforme dins de la franja (turnout ± turnoutBand) i hi aplica la
 *    mobilització diferencial respecte de la participació central (el PSC guanya si surt més baixa).
 *  - Després es renormalitza i s'aplica D'Hondt amb la barrera del 5%. Llavor configurable.
 */
export interface SimParams { n: number; seed: number; scale: number }
export const DEFAULT_SIM: SimParams = { n: 2000, seed: MOTOR.llavor, scale: MOTOR.escala_errors };

export interface SimResult {
  n: number;
  seed: number;
  pscSeatsHist: Record<number, number>;
  majorityShare: number;
  forks: Partial<Record<FamilyId, { seats: [number, number]; share: [number, number]; median: number }>>;
}

const BLOCKS = MOTOR.blocs_errors as Record<string, number>[];
const POOL = MOTOR.errors_per_familia as Record<string, number[]>;
const q = (a: number[], x: number) => { const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(x * b.length))]; };
const sd = (p: number) => { const c = Math.min(99.5, Math.max(0.5, p)); return Math.sqrt(c * (100 - c)); };

export function simulate(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, sp: SimParams = DEFAULT_SIM): SimResult {
  const rand = mulberry32(sp.seed);
  const pick = (a: number[]) => a[Math.floor(rand() * a.length)];
  const base = project(input, params);
  const fams = (Object.keys(base.shares) as FamilyId[]).filter((f) => f !== 'LOC');
  const S: Record<string, number[]> = {}, P: Record<string, number[]> = {}, hist: Record<number, number> = {};
  let maj = 0;
  for (let i = 0; i < sp.n; i++) {
    const b = BLOCKS[Math.floor(rand() * BLOCKS.length)];
    const v: Record<string, number> = {};
    for (const f of fams) {
      const p = base.shares[f]!;
      const z = b[f] ?? pick((POOL[f]?.length ?? 0) >= 15 ? POOL[f] : POOL._);
      v[f] = Math.max(0.05, p + sp.scale * z * sd(p));
    }
    const loc = base.shares.LOC ?? 0;
    let vlk: number;
    const vl = Math.max(0, loc + sp.scale * pick(POOL._) * sd(loc));
    const k = (100 - base.blank) / (Object.values(v).reduce((a, x) => a + x, 0) + vl);
    for (const f of fams) v[f] *= k;
    const H = params.hypotheses;
    if (H.turnoutBand > 0 && H.turnoutEffect) {
      const t = H.turnout + (2 * rand() - 1) * H.turnoutBand;
      const w: Record<string, number> = { ...v, LOC: vl * k };
      mobilise(w, H.turnoutEffect * (H.turnout - t));
      for (const f of fams) v[f] = w[f];
      vlk = w.LOC;
    } else vlk = vl * k;
    const dh = dhondt(fams.map((f) => ({ id: f, votes: v[f] })), base.blank + vlk);
    for (const f of fams) { (S[f] ??= []).push(dh.seats[f] ?? 0); (P[f] ??= []).push(v[f]); }
    const p = dh.seats.PSC ?? 0; hist[p] = (hist[p] ?? 0) + 1; if (p >= 13) maj++;
  }
  const forks: SimResult['forks'] = {};
  for (const f of fams) forks[f] = { seats: [q(S[f], 0.1), q(S[f], 0.9)], share: [q(P[f], 0.1), q(P[f], 0.9)], median: q(S[f], 0.5) };
  if (!forks.PSC) forks.PSC = { seats: [0, 0], share: [0, 0], median: 0 };
  return { n: sp.n, seed: sp.seed, pscSeatsHist: hist, majorityShare: (100 * maj) / sp.n, forks };
}
