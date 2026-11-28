import type { FamilyId } from '../data/families';
import { byId, familyShares, validVotes } from '../data/elections';
import { dhondt, type DhondtResult } from './dhondt';

/**
 * MODEL EXPLORATORI v1.0 · GRANOLLERS (28/11/2026)
 *   Municipal(p) = Municipal2023(p) + β(p) · [General29N(p) − General23J(p)]
 * β calibrats amb l'històric de Granollers (parells 2015, 2019 i 2023). No és una predicció estadística validada: n = 3.
 * Llistes sense equivalent a les generals (Primàries, Aliança Catalana si no es presenta al 29N, llistes locals): percentatge fix (hipòtesi).
 * Un espai amb llista municipal el 2023 però sense candidatura al 29N (CUP) es manté al nivell de 2023 (Δ = 0).
 * Qualsevol canvi s'ha de registrar a docs/DECISIONS.md.
 */
export const MODEL_VERSION = '1.1';

export interface Hypotheses {
  /** Efecte Barnusell: punts que guanya el PSC, presos de l'ERC i Junts (màx. el 50% del seu vot). Decisió de l'equip. */
  candidateEffect: number;
  /** Punts del vot general d'ERC atribuïts a Podemos (llista conjunta al 29N), que es traslladen a l'espai Comuns. */
  podemInErc: number;
  /** Vots d'exvotants de la CUP que van a ERC al 29N i que no es compten com a creixement d'ERC. */
  cupVotesInErc: number;
  /** Correcció manual del PSC a l'ERC (sense ús; es manté a 0 per traçabilitat amb el motor de referència). */
  ercBias: number;
  /** % de vots vàlids de Primàries Granollers (llista local amb regidors). */
  priShare: number;
  /** Base pròpia d'Aliança Catalana (% de vàlids: vot nou i d'altres espais, presa proporcionalment) si no té candidatura a les generals introduïdes. */
  acShare: number;
  /** % del vot de Primàries que absorbeix Aliança Catalana. Lectura de l'equip (28/11/2026). */
  acFromPRI: number;
  /** % del vot de Junts que absorbeix Aliança Catalana (sobretot al centre). Lectura de l'equip. */
  acFromJUN: number;
  /** Punts del PSC que van a Aliança Catalana (vot de centre de ciutat). Lectura de l'equip. */
  acFromPSC: number;
  /** Punts que guanya Vox a costa del PSC al vot obrer, a més del que marquin les generals. Lectura de l'equip. */
  voxFromPSC: number;
  /** Punts addicionals de Vox presos proporcionalment de la resta d'espais (sense el PSC). */
  voxFromOthers: number;
  /** % de vots vàlids per a llistes locals sense equivalent general i sense opcions d'escó. */
  localLists: number;
  /** Ràtio votants municipals / votants generals (només per estimar vots absoluts). */
  turnoutRatio: number;
}
export interface FamilyParam { beta: number; ratio: number; runs: boolean }
export interface ModelParams { families: Record<Exclude<FamilyId, 'LOC' | 'ALT'>, FamilyParam>; hypotheses: Hypotheses }

export const DEFAULT_PARAMS: ModelParams = {
  families: {
    PSC: { beta: 0.05, ratio: 1.0, runs: true },
    ERC: { beta: 0.3, ratio: 0.8, runs: true },
    COM: { beta: 0.35, ratio: 0.35, runs: true },
    PP: { beta: 0.45, ratio: 0.55, runs: true },
    VOX: { beta: 0.8, ratio: 0.8, runs: true },
    JUN: { beta: 0.9, ratio: 1.05, runs: true },
    CS: { beta: 0.6, ratio: 0.6, runs: false },
    CUP: { beta: 0.05, ratio: 2.0, runs: true },
    AC: { beta: 0.9, ratio: 0.9, runs: true },
    PRI: { beta: 0, ratio: 0, runs: true },
  },
  hypotheses: { candidateEffect: 1, podemInErc: 2.2, cupVotesInErc: 414, ercBias: 0, priShare: 6.75, acShare: 2, acFromPRI: 50, acFromJUN: 25, acFromPSC: 1, voxFromPSC: 1, voxFromOthers: 0.5, localLists: 5.1, turnoutRatio: 0.78 },
};

/** Escenaris de referència guardats (Scenario Lab). */
export const PRESETS: { id: string; label: string; note: string; params: ModelParams }[] = [
  { id: 'v1.1', label: 'Aliança i Vox forts (v1.1, per defecte)', note: "Lectura de l'equip del 28/11/2026: AC absorbeix Primàries, part de Junts i part del PSC del centre; Vox creix al vot obrer.", params: DEFAULT_PARAMS },
  { id: 'v1.0', label: 'Sense transferències (v1.0)', note: 'AC al 3,4% del Parlament 2024 i Vox només segons les generals.', params: { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, acShare: 3.4, acFromPRI: 0, acFromJUN: 0, acFromPSC: 0, voxFromPSC: 0, voxFromOthers: 0 } } },
];

/** Mou `pts` punts cap a `to`, presos de `from` (o proporcionalment de tots menys `to` i `exclude`). Mai deixa un espai per sota de 0. */
function transfer(m: Partial<Record<FamilyId, number>>, to: FamilyId, pts: number, from?: FamilyId, exclude: FamilyId[] = []) {
  if (!(pts > 0) || m[to] == null) return 0;
  if (from) { const x = Math.min(pts, m[from] ?? 0); if (x > 0) { m[from]! -= x; m[to]! += x; } return x; }
  const o = (Object.keys(m) as FamilyId[]).filter((f) => f !== to && !exclude.includes(f) && f !== 'LOC'), os = o.reduce((a, f) => a + m[f]!, 0);
  if (!os) return 0;
  const x = Math.min(pts, os);
  o.forEach((f) => (m[f]! -= (x * m[f]!) / os)); m[to]! += x; return x;
}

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
  const fams = new Set<FamilyId>([...(Object.keys(BASE_M23) as FamilyId[]), ...(Object.keys(sh) as FamilyId[]), 'PRI', 'AC']);
  for (const f of fams) {
    if (f === 'ALT' || f === 'LOC') continue;
    const p = params.families[f as keyof ModelParams['families']];
    if (!p || !p.runs) continue;
    let v: number;
    if (f === 'PRI') v = H.priShare;
    else if (f === 'AC' && !(sh.AC! > 0)) v = H.acShare;
    else if (f in BASE_M23) v = BASE_M23[f] + p.beta * ((f in sh ? sh[f]! : BASE_G23[f] ?? 0) - (BASE_G23[f] ?? 0));
    else v = p.ratio * (sh[f] ?? 0);
    if (v <= 0) continue;
    if (noise) v += noise(f, v);
    if (v > 0.05) m[f] = v;
  }
  steps.push({ label: 'Canvi a les generals (β)', psc: m.PSC ?? 0 });
  m.LOC = H.localLists;
  const blank = BLANK_M23;
  const total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
  const k = (100 - blank) / total;
  for (const f in m) m[f as FamilyId]! *= k;
  steps.push({ label: 'Normalització (Cs i fixos)', psc: m.PSC ?? 0 });
  // Transferències de l'equip (v1.1): AC absorbeix Primàries, Junts i PSC del centre; Vox creix al vot obrer.
  if (m.AC != null && !(sh.AC! > 0)) {
    transfer(m, 'AC', ((m.PRI ?? 0) * H.acFromPRI) / 100, 'PRI');
    transfer(m, 'AC', ((m.JUN ?? 0) * H.acFromJUN) / 100, 'JUN');
    transfer(m, 'AC', H.acFromPSC, 'PSC');
  }
  if (m.VOX != null) { transfer(m, 'VOX', H.voxFromPSC, 'PSC'); transfer(m, 'VOX', H.voxFromOthers, undefined, ['PSC']); }
  steps.push({ label: 'Aliança i Vox', psc: m.PSC ?? 0 });
  // Correcció manual (0 per defecte)
  if (H.ercBias && m.PSC) { const b = Math.min(H.ercBias, m.PSC); m.PSC -= b; m.ERC = (m.ERC ?? 0) + b; }
  // Efecte Barnusell: primer d'ERC i Junts (fins al 50% del seu vot); la resta, proporcional de tothom
  const c = H.candidateEffect;
  if (c && m.PSC) {
    const src = (['ERC', 'JUN'] as FamilyId[]).filter((f) => m[f]);
    const ss = src.reduce((a, f) => a + m[f]!, 0), t = Math.min(c, ss * 0.5);
    if (t > 0) { src.forEach((f) => (m[f]! -= (t * m[f]!) / ss)); m.PSC += t; }
    const rest = c < 0 ? c : c - t;
    if (rest) { const o = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'PSC'), os = o.reduce((a, f) => a + m[f]!, 0); o.forEach((f) => (m[f]! -= (rest * m[f]!) / os)); m.PSC += rest; }
  }
  steps.push({ label: 'Efecte Barnusell', psc: m.PSC ?? 0 });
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
