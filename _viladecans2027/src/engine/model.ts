import type { FamilyId } from '../data/families';
import { byId, familyShares, validVotes } from '../data/elections';
import { dhondt, type DhondtResult } from './dhondt';

/**
 * MODEL EXPLORATORI v1.0 (28/11/2026)
 *   Municipal(p) = Municipal2023(p) + β(p) · [General29N(p) − General23J(p)]
 * No és una predicció estadística validada: n = 3 parells general–municipal.
 * Els valors per defecte reprodueixen el briefing original. Qualsevol canvi s'ha de registrar a docs/DECISIONS.md.
 */
export const MODEL_VERSION = '1.0';

export interface Hypotheses {
  /** Efecte Olga: punts que guanya el PSC, presos de l'ERC i Junts (màx. el 50% del seu vot). Hipòtesi de l'equip. */
  olgaEffect: number;
  /** Punts del vot general d'ERC atribuïts a Podemos (llista conjunta al 29N), que es traslladen a l'espai Comuns. */
  podemInErc: number;
  /** Vots d'exvotants de la CUP que van a ERC al 29N i que no es compten com a creixement d'ERC. */
  cupVotesInErc: number;
  /** Correcció manual del PSC a l'ERC (retirada a la v1.0; es manté a 0 per traçabilitat). */
  ercBias: number;
  /** % de vots vàlids per a llistes locals sense equivalent general. */
  localLists: number;
  /** Ràtio votants municipals / votants generals (només per estimar vots absoluts). */
  turnoutRatio: number;
}
export interface FamilyParam { beta: number; ratio: number; runs: boolean }
export interface ModelParams { families: Record<Exclude<FamilyId, 'LOC' | 'ALT'>, FamilyParam>; hypotheses: Hypotheses }

export const DEFAULT_PARAMS: ModelParams = {
  families: {
    PSC: { beta: 0.1, ratio: 0.9, runs: true },
    ERC: { beta: 0.25, ratio: 1.5, runs: true },
    COM: { beta: 0.9, ratio: 0.6, runs: true },
    PP: { beta: 0.75, ratio: 0.65, runs: true },
    VOX: { beta: 0.9, ratio: 0.95, runs: true },
    JUN: { beta: 0.7, ratio: 1.1, runs: true },
    CS: { beta: 0.7, ratio: 0.8, runs: false },
    CUP: { beta: 0.8, ratio: 0.8, runs: false },
    AC: { beta: 0.9, ratio: 0.9, runs: false },
  },
  hypotheses: { olgaEffect: 2, podemInErc: 3, cupVotesInErc: 148, ercBias: 0, localLists: 4.9, turnoutRatio: 0.76 },
};

// Bases observades
const M23 = byId('M2023'), G23 = byId('G2023');
export const BASE_M23 = familyShares(M23) as Record<string, number>;
export const BASE_G23 = familyShares(G23) as Record<string, number>;
export const BLANK_M23 = (100 * (M23.blank ?? 0)) / validVotes(M23);

export interface CandidateInput { id: string; name: string; family: FamilyId; votes: number }
export interface GeneralInput {
  census?: number; blank: number; null: number; candidates: CandidateInput[];
  /** Eleccions històriques: no s'hi apliquen els ajustos específics del 29N (Podemos i CUP dins ERC). */
  historical?: boolean;
}

export interface Projection {
  shares: Partial<Record<FamilyId, number>>;   // % sobre vàlids municipals (inclou LOC; no inclou blanc)
  blank: number;                               // % blanc municipal
  municipalValid: number;                      // vots vàlids municipals estimats
  generalShares: Partial<Record<FamilyId, number>>;
  generalValid: number;
  seats: Record<string, number>;
  dh: DhondtResult;
  steps: { label: string; psc: number }[];     // contribució pas a pas al % del PSC (waterfall)
}

export function generalShares(input: GeneralInput, adjust = true, h?: Hypotheses) {
  const tot: Partial<Record<FamilyId, number>> = {};
  let cand = 0;
  for (const c of input.candidates) { const v = Math.max(0, c.votes || 0); tot[c.family] = (tot[c.family] ?? 0) + v; cand += v; }
  const valid = cand + Math.max(0, input.blank || 0);
  const sh: Partial<Record<FamilyId, number>> = {};
  for (const k in tot) sh[k as FamilyId] = valid ? (100 * tot[k as FamilyId]!) / valid : 0;
  if (adjust && h && valid && !input.historical) {
    if (h.podemInErc > 0 && sh.ERC) { const x = Math.min(h.podemInErc, sh.ERC); sh.ERC -= x; sh.COM = (sh.COM ?? 0) + x; }
    if (h.cupVotesInErc > 0 && sh.ERC) sh.ERC -= Math.min((100 * h.cupVotesInErc) / valid, sh.ERC);
  }
  return { sh, valid };
}

/** Projecta el vot municipal a partir d'un vot general. `noise` permet afegir pertorbacions (Monte Carlo). */
export function project(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, noise?: (f: FamilyId, v: number) => number): Projection {
  const H = params.hypotheses;
  const { sh, valid } = generalShares(input, true, H);
  const raw = generalShares(input, false).sh;
  const m: Partial<Record<FamilyId, number>> = {};
  const steps: { label: string; psc: number }[] = [{ label: 'Municipals 2023', psc: BASE_M23.PSC }];
  const fams = new Set<FamilyId>([...(Object.keys(BASE_M23) as FamilyId[]), ...(Object.keys(sh) as FamilyId[])]);
  for (const f of fams) {
    if (f === 'ALT' || f === 'LOC') continue;
    const p = params.families[f as keyof ModelParams['families']];
    if (!p || !p.runs) continue;
    const g = sh[f] ?? 0;
    let v = f in BASE_M23 ? BASE_M23[f] + p.beta * (g - (BASE_G23[f] ?? 0)) : p.ratio * g;
    if (noise) v += noise(f, v);
    if (v > 0.05) m[f] = v;
  }
  steps.push({ label: 'Canvi a les generals (β)', psc: m.PSC ?? 0 });
  m.LOC = H.localLists;
  const blank = BLANK_M23;
  const total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
  const k = (100 - blank) / total;
  for (const f in m) m[f as FamilyId]! *= k;
  steps.push({ label: 'Normalització (Cs i absents)', psc: m.PSC ?? 0 });
  // Correcció manual (0 per defecte)
  if (H.ercBias && m.PSC) { const b = Math.min(H.ercBias, m.PSC); m.PSC -= b; m.ERC = (m.ERC ?? 0) + b; }
  // Efecte Olga: primer d'ERC i Junts (fins al 50% del seu vot); la resta, proporcional de tothom
  const c = H.olgaEffect;
  if (c && m.PSC) {
    const src = (['ERC', 'JUN'] as FamilyId[]).filter((f) => m[f]);
    const ss = src.reduce((a, f) => a + m[f]!, 0), t = Math.min(c, ss * 0.5);
    if (t > 0) { src.forEach((f) => (m[f]! -= (t * m[f]!) / ss)); m.PSC += t; }
    const rest = c < 0 ? c : c - t;
    if (rest) { const o = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'PSC'), os = o.reduce((a, f) => a + m[f]!, 0); o.forEach((f) => (m[f]! -= (rest * m[f]!) / os)); m.PSC += rest; }
  }
  steps.push({ label: 'Hipòtesi efecte Olga', psc: m.PSC ?? 0 });
  const municipalValid = valid * H.turnoutRatio;
  const entries = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: (m[f]! / 100) * municipalValid }));
  // Les llistes locals compten per a la barrera com a vots vàlids però no s'hi assignen escons (llistes diverses).
  const dh = dhondt(entries, ((blank + (m.LOC ?? 0)) / 100) * municipalValid);
  return { shares: m, blank, municipalValid, generalShares: raw, generalValid: valid, seats: dh.seats, dh, steps };
}

/** Punts de vot que li falten (positiu) o li sobren (negatiu) al PSC per al 13è regidor, prenent-los proporcionalment de la resta. */
export function gapToMajority(shares: Partial<Record<FamilyId, number>>, blank: number, seatsNeeded = 13) {
  const has = (x: number) => {
    const o = { ...shares } as Record<string, number>;
    const others = Object.keys(o).filter((f) => f !== 'PSC'), os = others.reduce((a, f) => a + o[f], 0);
    others.forEach((f) => (o[f] -= (x * o[f]) / os));
    o.PSC = (o.PSC ?? 0) + x;
    const entries = Object.keys(o).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: o[f] }));
    return (dhondt(entries, blank + (o.LOC ?? 0)).seats.PSC ?? 0) >= seatsNeeded;
  };
  let lo = -40, hi = 40;
  if (!has(hi)) return null;
  for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (has(md)) hi = md; else lo = md; }
  return hi;
}

/** Entrada a partir d'una elecció general històrica (per comparar amb el 23J). */
export function inputFromElection(id: string): GeneralInput {
  const e = byId(id);
  return { historical: true, census: e.census, blank: e.blank ?? 0, null: e.null ?? 0, candidates: e.rows.map((r, i) => ({ id: `${id}-${i}`, name: r.label, family: r.family, votes: r.votes })) };
}
