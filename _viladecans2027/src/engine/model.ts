import type { FamilyId } from '../data/families';
import { byId, familyShares, validVotes } from '../data/elections';
import { dhondt, type DhondtResult } from './dhondt';
import MOTOR from '../data/motor.json';

/**
 * MOTOR ESTADÍSTIC v2.0 (04/12/2026) · model S2 de _model/ (Python), validat fora de mostra
 * amb 12 municipis i 8 municipals (1995–2023). Vegeu _model/ESPECIFICACIO_MOTOR.md.
 *
 *   Família que repeteix:  ŷ_f = Municipal2023_f + β_f · (General recent_f − General 23J_f)
 *   Família nova:          ŷ_f = ràtio_f · (General recent_f, o Parlament 2024 si no s'hi va presentar)
 *   ERC i Comuns (29N, ERC+Podem en una llista): senyal de bloc, sense repartir Podem.
 *   Llistes locals: el seu % de 2023. Blanc: el de 2023. Normalització a 100 i D'Hondt.
 * El senyal autonòmic del model S2 és zero el 2027 (les autonòmiques de 2024 són les més properes a la
 * municipal de 2023), per això no hi apareix.
 *
 * v2.1 (04/12/2026) · Participació i mobilització diferencial:
 *   - Participació per defecte: franja de l'equip de dades de TOC, 49–53% (central 51%), en lloc del 59,5% del model T1.
 *   - ΔPSC = e · (participació T1 − participació suposada), presa proporcionalment de la resta de candidatures.
 *     e = 0,38 punts de PSC per punt de participació (model/mobilitzacio.py: residus fora de mostra del S2 de
 *     12 municipis, 1995–2023, efectes fixos de municipi; p = 0,01). Amb menys participació, el PSC hi guanya.
 *   - A la simulació, cada escenari sorteja una participació dins de la franja i hi aplica el mateix efecte.
 * Les hipòtesis de context de l'equip (efecte alcaldessa, desgast, Aliança) són controls separats i, per defecte,
 * desactivades: el resultat per defecte és el del model.
 */
export const MODEL_VERSION = '2.1';

export type ModelFamily = 'PSC' | 'ERC' | 'COM' | 'PP' | 'VOX' | 'JUN' | 'CS' | 'CUP' | 'AC' | 'ALH';
export const MODEL_FAMILIES: ModelFamily[] = ['PSC', 'ERC', 'COM', 'PP', 'VOX', 'JUN', 'CS', 'CUP', 'AC', 'ALH'];

export interface Hypotheses {
  /** Efecte alcaldessa: punts al PSC, presos d'ERC, Junts i Comuns (màx. 60% del seu vot). Hipòtesi H4 de l'equip. */
  olgaEffect: number;
  /** Retirada de la cap de llista dels Comuns: punts que perden els Comuns; la meitat va al PSC i la resta, a l'abstenció. Hipòtesi H5. */
  comWithdrawal: number;
  /** El PP consolida part de l'avenç del 29N: punts al PP, presos proporcionalment de la resta. Hipòtesi H6. */
  ppGain: number;
  /** Fi del desgast del mandat anterior: punts que passen d'ERC al PSC. Hipòtesi H2 de l'equip. */
  ercWear: number;
  /** Nivell d'Aliança Catalana (% vàlids), pres de Vox i PP. 0 = el que dona el model. Hipòtesi H3 de l'equip. */
  acLevel: number;
  /** % de vàlids de les llistes locals sense equivalent general (2023: 4,87%). */
  localLists: number;
  /** Participació municipal suposada (% del cens). Per defecte, el centre de la franja de l'equip de dades (51%). */
  turnout: number;
  /** Amplada de la franja de participació (± punts) que es sorteja a la simulació. Per defecte ±2 (49–53%). */
  turnoutBand: number;
  /** Mobilització diferencial: punts de PSC per cada punt de participació per sota de la del model T1 (59,5%). 0 = sense efecte. */
  turnoutEffect: number;
}
export interface FamilyParam { beta: number; ratio: number; runs: boolean }
export interface ModelParams { families: Record<ModelFamily, FamilyParam>; hypotheses: Hypotheses }

const coef = MOTOR.coeficients as Record<string, { beta_generals: number }>;
const ratio = MOTOR.ratio_entrada as Record<string, number>;
const runs = MOTOR.oferta2027 as Record<string, boolean>;
/** Participació que el model S2 du implícita (model de participació T1 amb el 29N). Referència de la mobilització diferencial. */
export const TURNOUT_REF = MOTOR.participacio.central;
const TEAM_T = MOTOR.participacio_equip;
export const DEFAULT_PARAMS: ModelParams = {
  families: Object.fromEntries(MODEL_FAMILIES.map((f) => [f, {
    beta: +(coef[f]?.beta_generals ?? MOTOR.coeficients_comuns.beta_generals).toFixed(2),
    ratio: +(ratio[f] ?? MOTOR.ratio_entrada_comuna).toFixed(2),
    runs: runs[f] ?? false,
  }])) as Record<ModelFamily, FamilyParam>,
  hypotheses: {
    olgaEffect: 0, comWithdrawal: 0, ppGain: 0, ercWear: 0, acLevel: 0, localLists: 4.87,
    turnout: TEAM_T.central, turnoutBand: (TEAM_T.maxim - TEAM_T.minim) / 2, turnoutEffect: MOTOR.mobilitzacio.elasticitat,
  },
};

/** Preset amb les hipòtesis de context de l'equip (H1–H6 de config/viladecans.json). No és el model. */
export function teamPreset(): ModelParams {
  const p: ModelParams = structuredClone(DEFAULT_PARAMS);
  for (const h of MOTOR.hipotesis_context as { id: string; activa?: boolean; valor?: number; punts?: number; objectiu?: number }[]) {
    if (h.activa === false) continue;
    if (h.id === 'H1' && h.valor != null) p.families.PSC.beta = h.valor;
    if (h.id === 'H2' && h.punts != null) p.hypotheses.ercWear = h.punts;
    if (h.id === 'H3' && h.objectiu != null) p.hypotheses.acLevel = h.objectiu;
    if (h.id === 'H4' && h.punts != null) p.hypotheses.olgaEffect = h.punts;
    if (h.id === 'H5' && h.punts != null) p.hypotheses.comWithdrawal = h.punts;
    if (h.id === 'H6' && h.punts != null) p.hypotheses.ppGain = h.punts;
  }
  return p;
}

// Bases observades
const M23 = byId('M2023'), G23 = byId('G2023'), P24 = byId('P2024');
export const BASE_M23 = familyShares(M23) as Record<string, number>;
export const BASE_G23 = familyShares(G23) as Record<string, number>;
export const BASE_P24 = familyShares(P24) as Record<string, number>;
export const BLANK_M23 = (100 * (M23.blank ?? 0)) / validVotes(M23);
export const NULL_RATE_M23 = (M23.null ?? 0) / (M23.voters ?? 1);
export const CENSUS_29N = 52081;

export interface CandidateInput { id: string; name: string; family: FamilyId; votes: number }
export interface GeneralInput {
  census?: number; blank: number; null: number; candidates: CandidateInput[];
  /** Eleccions històriques: no s'hi aplica el senyal de bloc ERC+Comuns del 29N. */
  historical?: boolean;
}

export interface Projection {
  shares: Partial<Record<FamilyId, number>>;   // % sobre vàlids municipals (inclou LOC; no inclou blanc)
  blank: number;
  municipalValid: number;
  generalShares: Partial<Record<FamilyId, number>>;
  generalValid: number;
  seats: Record<string, number>;
  dh: DhondtResult;
  steps: { label: string; psc: number }[];
}

export function generalShares(input: GeneralInput) {
  const tot: Partial<Record<FamilyId, number>> = {};
  let cand = 0;
  for (const c of input.candidates) { const v = Math.max(0, c.votes || 0); tot[c.family] = (tot[c.family] ?? 0) + v; cand += v; }
  const valid = cand + Math.max(0, input.blank || 0);
  const sh: Partial<Record<FamilyId, number>> = {};
  for (const k in tot) sh[k as FamilyId] = valid ? (100 * tot[k as FamilyId]!) / valid : 0;
  return { sh, valid };
}

/** Senyal de les generals per família. 29N: ERC i Comuns com a bloc (ERC+Podem en una sola llista). */
export function signal(input: GeneralInput): Partial<Record<FamilyId, number>> {
  const { sh } = generalShares(input);
  const g: Partial<Record<FamilyId, number>> = { ...sh };
  if (!input.historical) {
    const now = (sh.ERC ?? 0) + (sh.COM ?? 0), ref = (BASE_G23.ERC ?? 0) + (BASE_G23.COM ?? 0);
    const R = ref > 0 ? now / ref : 1;
    g.ERC = (BASE_G23.ERC ?? 0) * R; g.COM = (BASE_G23.COM ?? 0) * R;
  }
  return g;
}

/** Mou `pts` punts cap a `to` des de `from`, en proporció al pes de cada font (màx. 60% del total de les fonts). */
export function shift(m: Partial<Record<FamilyId, number>>, to: FamilyId, pts: number, from: FamilyId[]) {
  const src = from.filter((f) => (m[f] ?? 0) > 0);
  const tot = src.reduce((a, f) => a + m[f]!, 0);
  const t = tot ? Math.max(-(m[to] ?? 0), Math.min(pts, 0.6 * tot)) : 0;
  src.forEach((f) => (m[f]! -= (t * m[f]!) / tot));
  m[to] = (m[to] ?? 0) + t;
}

/** Mobilització diferencial: `pts` punts al PSC (negatiu: en perd), presos proporcionalment de totes les altres candidatures i llistes. */
export function mobilise(m: Partial<Record<FamilyId, number>>, pts: number) {
  if (!pts) return;
  shift(m, 'PSC', pts, (Object.keys(m) as FamilyId[]).filter((f) => f !== 'PSC'));
}

/** Projecta el vot municipal a partir d'un vot general. `noise` es manté per compatibilitat (la simulació pertorba després). */
export function project(input: GeneralInput, params: ModelParams = DEFAULT_PARAMS, noise?: (f: FamilyId, v: number) => number): Projection {
  const H = params.hypotheses;
  const g = signal(input);
  const { sh: raw, valid } = generalShares(input);
  const m: Partial<Record<FamilyId, number>> = {};
  const steps: { label: string; psc: number }[] = [{ label: 'Municipals 2023', psc: BASE_M23.PSC }];
  for (const f of MODEL_FAMILIES) {
    const p = params.families[f];
    if (!p.runs) continue;
    let v = (BASE_M23[f] ?? 0) > 0
      ? BASE_M23[f] + p.beta * ((g[f] ?? 0) - (BASE_G23[f] ?? 0))
      : p.ratio * ((g[f] ?? 0) > 0 ? g[f]! : BASE_P24[f] ?? 0);
    if (noise) v += noise(f, v);
    v = Math.max(0, v);
    if (v > 0) m[f] = v;
  }
  steps.push({ label: 'Canvi a les generals (β)', psc: m.PSC ?? 0 });
  m.LOC = H.localLists;
  const blank = BLANK_M23;
  const total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
  const k = (100 - blank) / total;
  for (const f in m) m[f as FamilyId]! *= k;
  steps.push({ label: 'Normalització (Cs, CUP i absents)', psc: m.PSC ?? 0 });
  // Hipòtesis de context de l'equip (H2, H3, H4, H5, H6), en aquest ordre. Desactivades per defecte.
  if (H.ercWear) shift(m, 'PSC', H.ercWear, ['ERC']);
  if (H.acLevel > 0 && params.families.AC.runs) shift(m, 'AC', H.acLevel - (m.AC ?? 0), ['VOX', 'PP']);
  if (H.olgaEffect) shift(m, 'PSC', H.olgaEffect, ['ERC', 'JUN', 'COM']);
  if (H.comWithdrawal && (m.COM ?? 0) > 0) {
    // Els Comuns perden punts: la meitat va al PSC; l'altra meitat és abstenció (es reparteix proporcionalment en renormalitzar).
    const lost = Math.min(H.comWithdrawal, 0.6 * m.COM!);
    m.COM! -= lost; m.PSC = (m.PSC ?? 0) + lost / 2;
    const tot = Object.values(m).reduce((a, b) => a + (b ?? 0), 0), kk = (100 - blank) / tot;
    for (const f in m) m[f as FamilyId]! *= kk;
  }
  if (H.ppGain && (m.PP ?? 0) > 0) shift(m, 'PP', H.ppGain, (Object.keys(m) as FamilyId[]).filter((f) => f !== 'PP'));
  steps.push({ label: 'Hipòtesis de context', psc: m.PSC ?? 0 });
  mobilise(m, H.turnoutEffect * (TURNOUT_REF - H.turnout));
  steps.push({ label: 'Mobilització diferencial', psc: m.PSC ?? 0 });
  const census = input.census && !input.historical ? input.census : CENSUS_29N;
  const municipalValid = census * (H.turnout / 100) * (1 - NULL_RATE_M23);
  const entries = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: (m[f]! / 100) * municipalValid }));
  // Les llistes locals compten per a la barrera com a vots vàlids però no s'hi assignen escons (llistes diverses, totes <5%).
  const dh = dhondt(entries, ((blank + (m.LOC ?? 0)) / 100) * municipalValid);
  return { shares: m, blank, municipalValid, generalShares: raw, generalValid: valid, seats: dh.seats, dh, steps };
}

/** Punts de vot que li falten (positiu) o li sobren (negatiu) al PSC per al regidor `seatsNeeded`, prenent-los proporcionalment de la resta. */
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
