import { FOCUS, GOV, type FamilyId } from '../data/families';
import { byId, familyShares, validVotes } from '../data/elections';
import { dhondt, type DhondtResult } from './dhondt';

/**
 * MODEL EXPLORATORI v1.2 · BADALONA (30/11/2026)
 *   Municipal(p) = Municipal2023(p) + β(p) · [General29N(p) − General23J(p)]
 * β calibrats amb l'històric de Badalona (parells 2015, 2019 i 2023). No és una predicció estadística validada: n = 3,
 * i el 2019 ERC i Guanyem van anar en coalició (no es pot calibrar ERC amb aquell parell).
 * Després, en aquest ordre: espais que no es presenten (Cs, CUP) surten i es renormalitza; Guanyem es fixa al
 * percentatge de l'equip (no té equivalent a les generals); relleu de Dolors Sabater (vots de Guanyem que passen a ERC); Aliança Catalana arriba al percentatge fixat prenent vot de
 * cada espai segons el seu pes; efecte Montornès (ERC) i efecte Albiol (PP), en punts sobre la base de 2023.
 * L'efecte Albiol de 2023 (PP 55,7% a les municipals i 16,6% a les generals) ja és dins la base.
 * Ple de 27 regidors, majoria 14. Qualsevol canvi s'ha de registrar a docs/DECISIONS.md.
 */
export const MODEL_VERSION = '1.2';

export interface Hypotheses {
  /** Efecte Montornès: punts que guanya (o perd) ERC, presos primer de PSC, Comuns i Guanyem (màx. el 50% del seu vot). */
  candidateEffect: number;
  /** Efecte Albiol addicional: punts que guanya (o perd) el PP respecte de la base de 2023, repartits en proporció al vot de la resta. */
  ppEffect: number;
  /** Retorn al PSC: punts de vot municipal que passen del PP al PSC (votants socialistes que el 2023 van votar Albiol). */
  pscReturn: number;
  /** Punts del vot general d'ERC atribuïts a Podemos (llista conjunta al 29N), que es traslladen a l'espai Comuns. */
  podemInErc: number;
  /** Vots d'exvotants de la CUP que van a ERC al 29N i que no es compten com a creixement d'ERC. */
  cupVotesInErc: number;
  /** % de vots vàlids de Guanyem Badalona en Comú abans del relleu de Sabater i de les pèrdues cap a AC (llista municipal sense equivalent general). */
  gbeShare: number;
  /** Relleu de Dolors Sabater per Marcel Vivet: vots de Guanyem que passen a ERC (es converteixen a punts sobre els vàlids municipals estimats). */
  sabaterVotes: number;
  /** % de vots vàlids d'Aliança Catalana (no es presenta a les generals). */
  acShare: number;
  /** Pes relatiu de cada espai en el vot que Aliança pren (× el seu % de vot). Orientat per les correlacions per seccions. */
  acWJUN: number; acWERC: number; acWGBE: number; acWPP: number; acWVOX: number; acWPSC: number; acWCOM: number;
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
    ERC: { beta: 0.3, ratio: 0.8, runs: true },
    PSC: { beta: 0.3, ratio: 0.36, runs: true },
    PP: { beta: 0, ratio: 3.35, runs: true }, // v1.2: la pujada del PP al 29N (Albiol cap de llista) ja és dins la base municipal
    COM: { beta: 0.4, ratio: 0.45, runs: true },
    GBE: { beta: 0, ratio: 0, runs: true },
    JUN: { beta: 0.7, ratio: 0.92, runs: true },
    VOX: { beta: 0.2, ratio: 0.17, runs: true },
    AC: { beta: 0, ratio: 1.0, runs: true },
    CUP: { beta: 0, ratio: 0, runs: false },
    CS: { beta: 0.1, ratio: 0.13, runs: false },
    GER: { beta: 0, ratio: 0, runs: false },
  },
  hypotheses: {
    candidateEffect: 0, ppEffect: 0, pscReturn: 3.5, podemInErc: 2.8, cupVotesInErc: 836, gbeShare: 6.11, sabaterVotes: 2500, acShare: 4,
    acWJUN: 0.35, acWERC: 0.2, acWGBE: 0.15, acWPP: 0.25, acWVOX: 0.1, acWPSC: 0.03, acWCOM: 0.03,
    localLists: 1.32, turnoutRatio: 0.9,
  },
};

const AC_W: [FamilyId, keyof Hypotheses][] = [['JUN', 'acWJUN'], ['ERC', 'acWERC'], ['GBE', 'acWGBE'], ['PP', 'acWPP'], ['VOX', 'acWVOX'], ['PSC', 'acWPSC'], ['COM', 'acWCOM']];
const withH = (h: Partial<Hypotheses>): ModelParams => ({ ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, ...h } });

/** Escenaris de referència guardats (Scenario Lab). */
export const PRESETS: { id: string; label: string; note: string; params: ModelParams }[] = [
  { id: 'v1.2', label: 'Hipòtesis de l\'equip (v1.2, per defecte)', note: "Decisions de l'equip del 29-30/11/2026: tothom per separat, ERC sola, sense efecte Montornès addicional, 2.500 vots de Guanyem a ERC (relleu de Sabater), la pujada del PP a les generals no es trasllada a les municipals (β 0), Aliança al 4% sense entrar al ple i 3,5 punts del PP que tornen al PSC.", params: DEFAULT_PARAMS },
  { id: 'v1.1', label: 'Abans de la revisió del 30/11 (v1.1)', note: 'β PP 0,3, Aliança al 2% i sense retorn al PSC.', params: { ...DEFAULT_PARAMS, families: { ...DEFAULT_PARAMS.families, PP: { ...DEFAULT_PARAMS.families.PP, beta: 0.3 } }, hypotheses: { ...DEFAULT_PARAMS.hypotheses, acShare: 2, acWPP: 0.1, pscReturn: 0 } } },
  { id: 'v1.0', label: 'Sense efecte Sabater (v1.0)', note: 'Hipòtesis inicials del 29/11: Guanyem conserva el vot de 2023, β PP 0,3, Aliança al 2% i sense retorn al PSC.', params: { ...DEFAULT_PARAMS, families: { ...DEFAULT_PARAMS.families, PP: { ...DEFAULT_PARAMS.families.PP, beta: 0.3 } }, hypotheses: { ...DEFAULT_PARAMS.hypotheses, acShare: 2, acWPP: 0.1, pscReturn: 0, sabaterVotes: 0 } } },
  { id: 'erc2', label: 'Efecte Montornès +2', note: 'ERC guanya 2 punts, presos primer de PSC, Comuns i Guanyem.', params: withH({ candidateEffect: 2 }) },
  { id: 'albiol-5', label: 'Desgast d\'Albiol (−5)', note: 'El PP perd 5 punts respecte de la base de 2023 (p. ex. per compatibilitzar l\'alcaldia amb el Congrés).', params: withH({ ppEffect: -5 }) },
  { id: 'albiol-10', label: 'Desgast d\'Albiol fort (−10)', note: 'El PP perd 10 punts: per sota del 2019 en proporció al vot general.', params: withH({ ppEffect: -10 }) },
  { id: 'ac6', label: 'Aliança forta (6%)', note: 'AC al 6% (Parlament 2024 a Badalona: 1,8%).', params: withH({ acShare: 6 }) },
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
/** Suma `c` punts a `f` (o els resta si és negatiu), compensant la resta en proporció al seu vot. */
function shiftProportional(m: Partial<Record<FamilyId, number>>, f: FamilyId, c: number) {
  if (!c || !m[f]) return;
  const x = c < 0 ? Math.max(c, -m[f]!) : c;
  const o = (Object.keys(m) as FamilyId[]).filter((k) => k !== f && k !== 'LOC' && m[k]! > 0), os = o.reduce((a, k) => a + m[k]!, 0);
  if (!os) return;
  const y = Math.min(x, os); // no es pot prendre més del que tenen els altres
  o.forEach((k) => (m[k]! -= (y * m[k]!) / os)); m[f]! += y;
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
    if (f === 'ALT' || f === 'LOC' || f === 'GBE' || f === 'AC') continue;
    const p = P[f as ParamFamily];
    if (!p) continue;
    let v: number;
    if (f in BASE_M23) v = BASE_M23[f] + p.beta * ((f in sh ? sh[f]! : BASE_G23[f] ?? 0) - (BASE_G23[f] ?? 0));
    else v = p.ratio * (sh[f] ?? 0);
    if (v > 0) m[f] = v;
  }
  m.GBE = P.GBE.runs ? H.gbeShare : 0;
  m.AC = acInGeneral ? P.AC.ratio * sh.AC! || 0 : 0;
  const steps: { label: string; v: number }[] = [{ label: 'Municipals 2023', v: BASE_M23[FOCUS] }, { label: 'Generals (β)', v: m[FOCUS] ?? 0 }];
  // 2. Comuns (si no es presenten): el seu vot va a ERC, PSC i Guanyem (proporcionalment)
  if (!P.COM.runs && m.COM) {
    const dest = (['ERC', 'PSC', 'GBE'] as FamilyId[]).filter((f) => m[f] && P[f as ParamFamily].runs), ds = dest.reduce((a, f) => a + m[f]!, 0);
    if (ds) dest.forEach((f) => (m[f]! += (m.COM! * m[f]!) / ds));
    delete m.COM;
  }
  // 3. Altres espais que no es presenten (Cs, CUP, Guanyem si es desactiva…): surten del càlcul i es renormalitza
  for (const f of Object.keys(m) as FamilyId[]) if (P[f as ParamFamily] && !P[f as ParamFamily].runs) delete m[f];
  // 4. Soroll (Monte Carlo) i normalització al 100% dels vàlids sense blanc
  if (noise) for (const f of Object.keys(m) as FamilyId[]) if (m[f]! > 0 && !(f === 'AC' && !acInGeneral)) m[f]! += noise(f, m[f]!);
  for (const f of Object.keys(m) as FamilyId[]) if (!(m[f]! > 0.05)) delete m[f];
  m.LOC = H.localLists;
  const blank = BLANK_M23;
  const acNoise = noise && P.AC.runs && !acInGeneral ? noise('AC', H.acShare) : 0;
  let total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
  let k = (100 - blank) / total;
  for (const f in m) m[f as FamilyId]! *= k;
  steps.push({ label: 'Cs i CUP', v: m[FOCUS] ?? 0 });
  // 4b. Relleu de Dolors Sabater: vots de Guanyem que passen a ERC (punts sobre els vàlids municipals estimats)
  if (H.sabaterVotes > 0 && m.GBE && P[FOCUS as ParamFamily].runs) {
    const x = Math.min((100 * H.sabaterVotes) / (valid * H.turnoutRatio), m.GBE);
    m.GBE -= x; m[FOCUS] = (m[FOCUS] ?? 0) + x;
  }
  steps.push({ label: 'Relleu Sabater', v: m[FOCUS] ?? 0 });
  // 5. Aliança Catalana fins al % fixat: pren de cada espai segons pes × vot
  if (P.AC.runs && !acInGeneral) {
    const target = Math.max(0, H.acShare + acNoise), need = target - (m.AC ?? 0);
    if (need > 0) transferWeighted(m, 'AC', need, AC_W.map(([f, key]) => [f, H[key] as number]));
  }
  if (!P.AC.runs) delete m.AC;
  steps.push({ label: 'Aliança', v: m[FOCUS] ?? 0 });
  // 6. Efecte Albiol addicional (PP): proporcional a la resta
  if (H.ppEffect && P[GOV as ParamFamily].runs) shiftProportional(m, GOV, H.ppEffect);
  // 6b. Retorn al PSC: punts del PP al PSC (sense afectar la resta)
  if (H.pscReturn > 0 && m.PP && m.PSC) { const x = Math.min(H.pscReturn, m.PP); m.PP -= x; m.PSC += x; }
  steps.push({ label: 'Efecte Albiol', v: m[FOCUS] ?? 0 });
  // 7. Efecte Montornès: primer de PSC, Comuns i Guanyem (fins al 50% del seu vot); la resta, proporcional de tothom
  const c = H.candidateEffect;
  if (c && m[FOCUS]) {
    const src = (['PSC', 'COM', 'GBE'] as FamilyId[]).filter((f) => m[f]);
    const ss = src.reduce((a, f) => a + m[f]!, 0), t = c > 0 ? Math.min(c, ss * 0.5) : 0;
    if (t > 0) { src.forEach((f) => (m[f]! -= (t * m[f]!) / ss)); m[FOCUS]! += t; }
    const rest = c < 0 ? Math.max(c, -m[FOCUS]!) : c - t;
    if (rest) shiftProportional(m, FOCUS, rest);
  }
  steps.push({ label: 'Efecte Montornès', v: m[FOCUS] ?? 0 });
  total = Object.values(m).reduce((a, b) => a + (b ?? 0), 0); k = (100 - blank) / total;
  if (Math.abs(k - 1) > 1e-9) for (const f in m) m[f as FamilyId]! *= k;
  const municipalValid = valid * H.turnoutRatio;
  const entries = (Object.keys(m) as FamilyId[]).filter((f) => f !== 'LOC').map((f) => ({ id: f, votes: (m[f]! / 100) * municipalValid }));
  // Les llistes locals compten per a la barrera com a vots vàlids però no s'hi assignen escons (llistes diverses).
  const dh = dhondt(entries, ((blank + (m.LOC ?? 0)) / 100) * municipalValid);
  return { shares: m, blank, municipalValid, generalShares: raw, generalValid: valid, seats: dh.seats, dh, steps };
}

/** Posició d'ERC: distància en punts a la llista que té just davant (o darrere, si és segona) i rang entre les llistes. */
export function rankOf(shares: Partial<Record<FamilyId, number>>, f: FamilyId = FOCUS) {
  const order: FamilyId[] = (Object.keys(shares) as FamilyId[]).filter((k) => k !== 'LOC').sort((a, b) => (shares[b] ?? 0) - (shares[a] ?? 0));
  const i = order.indexOf(f);
  return { rank: i + 1, ahead: i > 0 ? order[i - 1] : undefined, behind: order[i + 1], gapAhead: i > 0 ? (shares[order[i - 1]] ?? 0) - (shares[f] ?? 0) : 0, gapBehind: (shares[f] ?? 0) - (shares[order[i + 1]] ?? 0) };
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
