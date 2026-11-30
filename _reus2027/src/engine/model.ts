import { FOCUS, type FamilyId } from '../data/families';
import { byId, familyShares, validVotes } from '../data/elections';
import { dhondt, type DhondtResult } from './dhondt';

/**
 * MODEL EXPLORATORI v1.0 · REUS (30/11/2026)
 *   Municipal(p) = Municipal2023(p) + β(p) · [General29N(p) − General23J(p)]
 * β calibrats amb l'històric de Reus (parells 2015, 2019 i 2023). No és una predicció estadística validada: n = 3.
 * Després, en aquest ordre: espais que no es presenten (Cs) surten i es renormalitza; Ara Reus i les llistes locals
 * prenen el % fixat (no tenen equivalent general); Aliança Catalana arriba al % fixat prenent vot de cada espai segons
 * el seu pes; efecte candidat d'ERC (Daniel Recasens).
 * Ple de 27 regidors (vegeu SEATS a data/families.ts). Qualsevol canvi s'ha de registrar a docs/DECISIONS.md.
 */
export const MODEL_VERSION = '1.0';

export interface Hypotheses {
  /** Efecte Recasens: punts que guanya ERC, presos primer de Junts i PSC (màx. el 50% del seu vot). Pendent de l'equip. */
  candidateEffect: number;
  /** Punts del vot general d'ERC atribuïts a Podemos (llista conjunta al 29N), que no es compten com a creixement d'ERC. */
  podemInErc: number;
  /** CUP: % dels vàlids que conserva la llista municipal (per sota del 5%, sense regidors). Hipòtesi de l'equip. */
  cupKeep: number;
  /** Part del vot que perd la CUP que va a ERC (la resta, a Aliança). */
  cupToErc: number;
  /** Vots d'exvotants de la CUP que van a ERC al 29N i que no es compten com a creixement d'ERC. */
  cupVotesInErc: number;
  /** % de vots vàlids d'Ara Reus (llista local sense equivalent general). */
  araShare: number;
  /** % de vots vàlids d'Aliança Catalana (no es presenta a les generals). Hipòtesi pendent de l'equip. */
  acShare: number;
  /** Pes relatiu de cada espai en el vot que Aliança pren (× el seu % de vot). Orientat per les correlacions per seccions. */
  acWJUN: number; acWARA: number; acWERC: number; acWVOX: number; acWPSC: number; acWPP: number; acWCUP: number;
  /** % de vots vàlids per a llistes locals sense equivalent general i sense opcions d'escó. */
  localLists: number;
  /** Ràtio votants municipals / votants generals (només per estimar vots absoluts). */
  turnoutRatio: number;
}
export interface FamilyParam { beta: number; ratio: number; runs: boolean }
export type ParamFamily = Exclude<FamilyId, 'LOC' | 'ALT'>;
export interface ModelParams { families: Record<ParamFamily, FamilyParam>; hypotheses: Hypotheses }

export const DEFAULT_PARAMS: ModelParams = {
  families: {
    ERC: { beta: 0.3, ratio: 1.0, runs: true },
    JUN: { beta: 0.6, ratio: 1.4, runs: true },
    PSC: { beta: 0.55, ratio: 0.75, runs: true },
    CUP: { beta: 0.5, ratio: 2.2, runs: true },
    ARA: { beta: 0, ratio: 0, runs: true },
    AC: { beta: 0, ratio: 1.0, runs: true },
    VOX: { beta: 0.9, ratio: 0.9, runs: true },
    PP: { beta: 0.4, ratio: 0.55, runs: true },
    COM: { beta: 0.3, ratio: 0.3, runs: true },
    CS: { beta: 0.5, ratio: 0.6, runs: false },
  },
  hypotheses: {
    candidateEffect: 0, podemInErc: 1.5, cupVotesInErc: 736, araShare: 8.28, acShare: 14,
    cupKeep: 3, cupToErc: 0.5,
    acWJUN: 0.6, acWARA: 0.05, acWERC: 0.05, acWVOX: 0.3, acWPSC: 0.02, acWPP: 0.2, acWCUP: 0.05,
    localLists: 7.6, turnoutRatio: 0.8,
  },
};

const AC_W: [FamilyId, keyof Hypotheses][] = [['JUN', 'acWJUN'], ['ARA', 'acWARA'], ['ERC', 'acWERC'], ['VOX', 'acWVOX'], ['PSC', 'acWPSC'], ['PP', 'acWPP'], ['CUP', 'acWCUP']];

/** Escenaris de referència guardats (Scenario Lab). */
export const PRESETS: { id: string; label: string; note: string; params: ModelParams }[] = [
  { id: 'v1.0', label: 'Valors per defecte (v1.0)', note: "Calibratge amb l'històric de Reus. Hipòtesis de l'equip (30/11/2026): Aliança al 14%, amb vot pres sobretot de Junts, Vox i el PP; la CUP es queda al 3% i el vot que perd va a parts iguals a ERC i Aliança. Efecte Recasens 0, Ara Reus i llistes locals com el 2023.", params: DEFAULT_PARAMS },
  { id: 'cup23', label: 'La CUP es manté', note: 'Comparació: la CUP conserva el vot municipal de 2023 (5,9%).', params: { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, cupKeep: 100 } } },
  { id: 'recasens2', label: 'Efecte Recasens +2', note: 'ERC guanya 2 punts addicionals, presos primer de Junts i PSC.', params: { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, candidateEffect: 2 } } },
  { id: 'ac4', label: 'Aliança al 4%', note: 'Aliança com al Parlament 2024 a Reus (4,0%): queda fora del ple.', params: { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, acShare: 4 } } },
  { id: 'noac', label: 'Aliança no es presenta', note: 'Comparació: el ple sense Aliança Catalana.', params: { ...DEFAULT_PARAMS, families: { ...DEFAULT_PARAMS.families, AC: { ...DEFAULT_PARAMS.families.AC, runs: false } } } },
  { id: 'noloc', label: 'Sense llistes locals petites', note: "Reus en Moviment, Entre Veïns i Valents no es presenten: el seu 7,6% es reparteix en proporció al vot.", params: { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, localLists: 0 } } },
];

/** Mou `pts` punts cap a `to`, presos de `from` en proporció a pes × vot (sense deixar cap espai per sota de 0). */
function transferWeighted(m: Partial<Record<FamilyId, number>>, to: FamilyId, pts: number, from: [FamilyId, number][]) {
  const src = from.filter(([f, w]) => w > 0 && (m[f] ?? 0) > 0 && f !== to);
  const den = src.reduce((a, [f, w]) => a + w * m[f]!, 0);
  if (!(pts > 0) || !den) return 0;
  const k = Math.min(pts / den, ...src.map(([, w]) => 1 / w)); // cap espai perd més del que té
  let moved = 0;
  for (const [f, w] of src) { const x = k * w * m[f]!; m[f]! -= x; moved += x; }
  m[to] = (m[to] ?? 0) + moved; return moved;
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
  steps: { label: string; v: number }[];       // contribució pas a pas al % d'ERC (waterfall)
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
  const H = params.hypotheses, P = params.families;
  const { sh, valid } = generalShares(input, true, H);
  const raw = generalShares(input, false).sh;
  const acInGeneral = (sh.AC ?? 0) > 0;
  // 1. Base 2023 + β · Δ generals (abans de soroll i sense els espais fixos)
  const m: Partial<Record<FamilyId, number>> = {};
  const fams = new Set<FamilyId>([...(Object.keys(BASE_M23) as FamilyId[]), ...(Object.keys(sh) as FamilyId[])]);
  for (const f of fams) {
    if (f === 'ALT' || f === 'LOC' || f === 'ARA' || f === 'AC') continue;
    const p = P[f as ParamFamily];
    if (!p) continue;
    let v: number;
    if (f in BASE_M23) v = BASE_M23[f] + p.beta * ((f in sh ? sh[f]! : BASE_G23[f] ?? 0) - (BASE_G23[f] ?? 0));
    else v = p.ratio * (sh[f] ?? 0);
    if (v > 0) m[f] = v;
  }
  m.ARA = P.ARA.runs ? H.araShare : 0;
  m.AC = acInGeneral ? P.AC.ratio * sh.AC! || 0 : 0;
  const steps: { label: string; v: number }[] = [{ label: 'Municipals 2023', v: BASE_M23[FOCUS] }, { label: 'Generals (β)', v: m[FOCUS] ?? 0 }];
  // 2. Comuns (si s'hi activa una candidatura i després no es presenta): el seu vot va a ERC i PSC (proporcionalment)
  if (!P.COM.runs && m.COM) {
    const dest = (['ERC', 'PSC'] as FamilyId[]).filter((f) => m[f] && P[f as ParamFamily].runs), ds = dest.reduce((a, f) => a + m[f]!, 0);
    if (ds) dest.forEach((f) => (m[f]! += (m.COM! * m[f]!) / ds));
    delete m.COM;
  }
  // 3. Altres espais que no es presenten (Cs, CUP): surten del càlcul i es renormalitza
  for (const f of Object.keys(m) as FamilyId[]) if (P[f as ParamFamily] && !P[f as ParamFamily].runs) delete m[f];
  // 5. Soroll (Monte Carlo) i normalització al 100% dels vàlids sense blanc
  if (noise) for (const f of Object.keys(m) as FamilyId[]) if (m[f]! > 0 && !(f === 'AC' && !acInGeneral)) m[f]! += noise(f, m[f]!);
  for (const f of Object.keys(m) as FamilyId[]) if (!(m[f]! > 0.05)) delete m[f];
  m.LOC = H.localLists;
  const blank = BLANK_M23;
  const acNoise = noise && P.AC.runs && !acInGeneral ? noise('AC', H.acShare) : 0;
  let total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
  let k = (100 - blank) / total;
  for (const f in m) m[f as FamilyId]! *= k;
  steps.push({ label: 'Cs, Ara Reus i locals', v: m[FOCUS] ?? 0 });
  // 6. Aliança Catalana fins al % fixat: pren de cada espai segons pes × vot
  if (P.AC.runs && !acInGeneral) {
    const target = Math.max(0, H.acShare + acNoise), need = target - (m.AC ?? 0);
    if (need > 0) transferWeighted(m, 'AC', need, AC_W.map(([f, key]) => [f, H[key] as number]));
  }
  if (!P.AC.runs) delete m.AC;
  steps.push({ label: 'Aliança', v: m[FOCUS] ?? 0 });
  // 6b. Desaparició de la CUP: conserva cupKeep i la resta va a ERC i Aliança
  if (H.cupKeep < 100 && m.CUP && m.CUP > H.cupKeep) {
    const lost = m.CUP - H.cupKeep, toErc = m.ERC != null ? lost * H.cupToErc : 0, toAc = m.AC != null ? lost - toErc : 0;
    m.CUP = H.cupKeep; if (toErc) m.ERC! += toErc; if (toAc) m.AC! += toAc;
    if (!toErc || !toAc) { const rest = lost - toErc - toAc; if (rest > 0) { const o = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'CUP' && f !== 'LOC'), os = o.reduce((a, f) => a + m[f]!, 0); o.forEach((f) => (m[f]! += (rest * m[f]!) / os)); } }
    if (!(m.CUP! > 0.05)) delete m.CUP;
  }
  steps.push({ label: 'CUP', v: m[FOCUS] ?? 0 });
  // 7. Efecte Recasens: primer de Junts i PSC (fins al 50% del seu vot); la resta, proporcional de tothom
  const c = H.candidateEffect;
  if (c && m[FOCUS]) {
    const src = (['JUN', 'PSC'] as FamilyId[]).filter((f) => m[f]);
    const ss = src.reduce((a, f) => a + m[f]!, 0), t = c > 0 ? Math.min(c, ss * 0.5) : 0;
    if (t > 0) { src.forEach((f) => (m[f]! -= (t * m[f]!) / ss)); m[FOCUS]! += t; }
    const rest = c < 0 ? Math.max(c, -m[FOCUS]!) : c - t;
    if (rest) { const o = (Object.keys(m) as FamilyId[]).filter((f) => f !== FOCUS && f !== 'LOC'), os = o.reduce((a, f) => a + m[f]!, 0); o.forEach((f) => (m[f]! -= (rest * m[f]!) / os)); m[FOCUS]! += rest; }
  }
  steps.push({ label: 'Efecte Recasens', v: m[FOCUS] ?? 0 });
  total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0); k = (100 - blank) / total;
  if (Math.abs(k - 1) > 1e-9) for (const f in m) m[f as FamilyId]! *= k;
  const municipalValid = valid * H.turnoutRatio;
  const entries = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: (m[f]! / 100) * municipalValid }));
  // Les llistes locals compten per a la barrera com a vots vàlids però no s'hi assignen escons (llistes diverses).
  const dh = dhondt(entries, ((blank + (m.LOC ?? 0)) / 100) * municipalValid);
  return { shares: m, blank, municipalValid, generalShares: raw, generalValid: valid, seats: dh.seats, dh, steps };
}

/** Diferència en punts entre ERC i la segona força (positiu: ERC primera força). Desempat per vots, com la LOREG (art. 196). */
export function leadOverSecond(shares: Partial<Record<FamilyId, number>>) {
  const others = (Object.keys(shares) as FamilyId[]).filter((f) => f !== FOCUS && f !== 'LOC').sort((a, b) => (shares[b] ?? 0) - (shares[a] ?? 0));
  return { lead: (shares[FOCUS] ?? 0) - (shares[others[0]] ?? 0), second: others[0] };
}

/** Punts de vot que li falten (positiu) o li sobren (negatiu) a ERC per arribar a `seatsNeeded`, prenent-los proporcionalment de la resta. */
export function gapToSeats(shares: Partial<Record<FamilyId, number>>, blank: number, seatsNeeded: number) {
  const has = (x: number) => {
    const o = { ...shares } as Record<string, number>;
    const others = Object.keys(o).filter((f) => f !== FOCUS), os = others.reduce((a, f) => a + o[f], 0);
    others.forEach((f) => (o[f] -= (x * o[f]) / os));
    o[FOCUS] = (o[FOCUS] ?? 0) + x;
    const entries = Object.keys(o).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: o[f] }));
    return (dhondt(entries, blank + (o.LOC ?? 0)).seats[FOCUS] ?? 0) >= seatsNeeded;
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
