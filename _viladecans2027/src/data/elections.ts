import type { FamilyId } from './families';
import sections2024 from './sections-parlament2024.json';

export type ElectionType = 'municipal' | 'general' | 'parlament';
export type DataStatus = 'official' | 'partial' | 'estimated';

export interface ElectionRow { label: string; family: FamilyId; votes: number; seats?: number; approx?: boolean }
export interface Election {
  id: string;
  type: ElectionType;
  date: string;          // ISO
  label: string;
  census?: number;
  voters?: number;
  null?: number;
  blank?: number;
  rows: ElectionRow[];
  status: DataStatus;
  /** Vots vàlids publicats quan la font no dona blancs/nuls però sí percentatges. */
  validOverride?: number;
  source: string;
  notes?: string;
}

const SRC_INTERIOR = "Ministeri de l'Interior, resultats per municipi (consultats via El Punt Avui i 3Cat)";

export const ELECTIONS: Election[] = [
  {
    id: 'M2015', type: 'municipal', date: '2015-05-24', label: 'Municipals 2015',
    census: 48582, voters: 26279, null: 217, blank: 355, status: 'official',
    source: `${SRC_INTERIOR}; historiaelectoral.com`,
    rows: [
      { label: 'PSC', family: 'PSC', votes: 9892, seats: 11 },
      { label: "C's", family: 'CS', votes: 3554, seats: 4 },
      { label: 'ERC', family: 'ERC', votes: 2660, seats: 3 },
      { label: 'ICV-EUiA', family: 'COM', votes: 2472, seats: 2 },
      { label: 'PP', family: 'PP', votes: 1750, seats: 2 },
      { label: 'Viladecans Sí Pot', family: 'COM', votes: 1696, seats: 2 },
      { label: 'Guanyem', family: 'COM', votes: 1643, seats: 1 },
      { label: 'CiU', family: 'JUN', votes: 1240, seats: 0 },
      { label: 'PxC', family: 'ALT', votes: 632, seats: 0 },
      { label: 'UPyD', family: 'ALT', votes: 168, seats: 0 },
    ],
  },
  {
    id: 'G2015', type: 'general', date: '2015-12-20', label: 'Generals 20D 2015',
    status: 'partial', source: SRC_INTERIOR, validOverride: 35813,
    notes: 'Sense cens, votants ni blancs a la font consultada. Vots vàlids deduïts del percentatge publicat del PSC (24,46%).',
    rows: [
      { label: 'En Comú Podem', family: 'COM', votes: 11580 },
      { label: 'PSC', family: 'PSC', votes: 8760 },
      { label: "C's", family: 'CS', votes: 6293 },
      { label: 'PP', family: 'PP', votes: 4174 },
      { label: 'ERC-CatSí', family: 'ERC', votes: 2259 },
      { label: 'Democràcia i Llibertat', family: 'JUN', votes: 1368 },
      { label: 'PACMA', family: 'ALT', votes: 465 },
      { label: 'Unió', family: 'ALT', votes: 344 },
      { label: 'UPyD', family: 'ALT', votes: 109 },
    ],
  },
  {
    id: 'G2016', type: 'general', date: '2016-06-26', label: 'Generals 26J 2016',
    census: 48557, voters: 32724, null: 189, blank: 255, status: 'partial', source: SRC_INTERIOR,
    notes: 'Candidatures minoritàries no desglossades a la font consultada.',
    rows: [
      { label: 'En Comú Podem', family: 'COM', votes: 10045 },
      { label: 'PSC', family: 'PSC', votes: 8086 },
      { label: "C's", family: 'CS', votes: 4961 },
      { label: 'PP', family: 'PP', votes: 4654 },
      { label: 'ERC-CatSí', family: 'ERC', votes: 2478 },
      { label: 'CDC', family: 'JUN', votes: 1218 },
      { label: 'PACMA', family: 'ALT', votes: 654 },
    ],
  },
  {
    id: 'G2019A', type: 'general', date: '2019-04-28', label: 'Generals 28A 2019',
    census: 49138, voters: 38749, null: 175, blank: 273, status: 'partial', source: SRC_INTERIOR,
    notes: 'Candidatures de menys de 100 vots no desglossades.',
    rows: [
      { label: 'PSC', family: 'PSC', votes: 13135 },
      { label: 'En Comú Podem', family: 'COM', votes: 7877 },
      { label: "C's", family: 'CS', votes: 6428 },
      { label: 'ERC-Sobiranistes', family: 'ERC', votes: 4790 },
      { label: 'Vox', family: 'VOX', votes: 1819 },
      { label: 'PP', family: 'PP', votes: 1786 },
      { label: 'JxCat', family: 'JUN', votes: 1193 },
      { label: 'PACMA', family: 'ALT', votes: 773 },
      { label: 'Front Republicà', family: 'ALT', votes: 301 },
      { label: 'Recortes Cero', family: 'ALT', votes: 111 },
    ],
  },
  {
    id: 'M2019', type: 'municipal', date: '2019-05-26', label: 'Municipals 2019',
    census: 49338, voters: 29452, blank: 158, status: 'partial', source: `${SRC_INTERIOR}; premsa local`,
    notes: "Font incompleta: PP, Vox, Junts i la resta de candidatures sense desglossament fiable (agrupades a «Resta»). Viladecans En Comú estimat a partir del 5,7%.",
    rows: [
      { label: 'PSC', family: 'PSC', votes: 11771, seats: 13 },
      { label: 'ERC', family: 'ERC', votes: 5216, seats: 5 },
      { label: "C's", family: 'CS', votes: 4442, seats: 4 },
      { label: 'Podem', family: 'COM', votes: 2119, seats: 2 },
      { label: 'Viladecans En Comú', family: 'COM', votes: 1671, seats: 1, approx: true },
      { label: 'Resta (PP, Junts, altres)', family: 'ALT', votes: 3948, seats: 0, approx: true },
    ],
  },
  {
    id: 'G2019N', type: 'general', date: '2019-11-10', label: 'Generals 10N 2019',
    voters: 36261, null: 216, blank: 292, status: 'partial', source: SRC_INTERIOR,
    rows: [
      { label: 'PSC', family: 'PSC', votes: 11504 },
      { label: 'En Comú Podem', family: 'COM', votes: 7016 },
      { label: 'ERC-Sobiranistes', family: 'ERC', votes: 4774 },
      { label: 'Vox', family: 'VOX', votes: 3148 },
      { label: "C's", family: 'CS', votes: 2988 },
      { label: 'PP', family: 'PP', votes: 2860 },
      { label: 'JxCat', family: 'JUN', votes: 1268 },
      { label: 'CUP', family: 'CUP', votes: 756 },
      { label: 'Más País', family: 'ALT', votes: 697 },
      { label: 'PACMA', family: 'ALT', votes: 555 },
    ],
  },
  {
    id: 'M2023', type: 'municipal', date: '2023-05-28', label: 'Municipals 2023',
    census: 49791, voters: 25700, null: 333, blank: 531, status: 'official',
    source: 'Resultats definitius (quivoto.cat, a partir de dades oficials)',
    notes: "Les dades provisionals de la nit electoral difereixen menys d'una dècima (PSC 38,12% provisional; 38,20% definitiu).",
    rows: [
      { label: 'PSC', family: 'PSC', votes: 9689, seats: 12 },
      { label: 'ERC', family: 'ERC', votes: 4817, seats: 5 },
      { label: 'PP', family: 'PP', votes: 2704, seats: 3 },
      { label: 'Vox', family: 'VOX', votes: 2513, seats: 3 },
      { label: 'Viladecans En Comú Podem', family: 'COM', votes: 2153, seats: 2 },
      { label: 'CM (Junts)', family: 'JUN', votes: 864, seats: 0 },
      { label: "C's", family: 'CS', votes: 861, seats: 0 },
      { label: 'A Tu Lado', family: 'LOC', votes: 767, seats: 0 },
      { label: 'Ara', family: 'LOC', votes: 285, seats: 0 },
      { label: 'Valents', family: 'LOC', votes: 183, seats: 0 },
    ],
  },
  {
    id: 'G2023', type: 'general', date: '2023-07-23', label: 'Generals 23J 2023',
    census: 49596, voters: 33560, null: 240, blank: 304, status: 'official', source: SRC_INTERIOR,
    rows: [
      { label: 'PSC', family: 'PSC', votes: 14381 },
      { label: 'Sumar', family: 'COM', votes: 5354 },
      { label: 'PP', family: 'PP', votes: 5230 },
      { label: 'Vox', family: 'VOX', votes: 3390 },
      { label: 'ERC', family: 'ERC', votes: 2709 },
      { label: 'Junts', family: 'JUN', votes: 937 },
      { label: 'PACMA', family: 'ALT', votes: 416 },
      { label: 'CUP', family: 'CUP', votes: 246 },
      { label: 'Front Obrer', family: 'ALT', votes: 158 },
      { label: 'PDeCAT', family: 'ALT', votes: 84 },
      { label: 'Recortes Cero', family: 'ALT', votes: 60 },
      { label: 'PCTC', family: 'ALT', votes: 51 },
    ],
  },
];

// Parlament 2024: suma oficial de les 47 seccions censals (full del projecte).
const S = sections2024 as { cusec: string; census: number; voters: number; null: number; blank: number; votes: Record<string, number> }[];
const sum = (f: (s: (typeof S)[number]) => number) => S.reduce((a, s) => a + f(s), 0);
export const PARLAMENT2024: Election = {
  id: 'P2024', type: 'parlament', date: '2024-05-12', label: 'Parlament 2024',
  census: sum((s) => s.census), voters: sum((s) => s.voters), null: sum((s) => s.null), blank: sum((s) => s.blank),
  status: 'official', source: 'Generalitat, resultats per secció censal (full «mapa intel·ligència electoral» del projecte)',
  notes: 'Suma de les 47 seccions censals. Només candidatures desglossades al full.',
  rows: (['PSC', 'PP', 'ERC', 'VOX', 'JUN', 'COM', 'ALT', 'CUP', 'AC'] as FamilyId[]).map((f) => ({
    label: { PSC: 'PSC', PP: 'PP', ERC: 'ERC', VOX: 'Vox', JUN: 'Junts', COM: 'Comuns Sumar', ALT: 'PACMA', CUP: 'CUP', AC: 'Aliança Catalana' }[f as string] as string,
    family: f, votes: sum((s) => s.votes[f] ?? 0),
  })),
};

export const SECTIONS_P2024 = S;

export const ALL_ELECTIONS = [...ELECTIONS, PARLAMENT2024].sort((a, b) => a.date.localeCompare(b.date));

export const byId = (id: string) => ALL_ELECTIONS.find((e) => e.id === id)!;

/** Vots vàlids = candidatures + blanc. Si no hi ha blanc a la font, només candidatures. */
export function validVotes(e: Election): number {
  if (e.validOverride) return e.validOverride;
  return e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0);
}
export function familyShares(e: Election): Partial<Record<FamilyId, number>> {
  const v = validVotes(e), out: Partial<Record<FamilyId, number>> = {};
  for (const r of e.rows) out[r.family] = (out[r.family] ?? 0) + (100 * r.votes) / v;
  return out;
}
export function familyVotes(e: Election): Partial<Record<FamilyId, number>> {
  const out: Partial<Record<FamilyId, number>> = {};
  for (const r of e.rows) out[r.family] = (out[r.family] ?? 0) + r.votes;
  return out;
}
export function familySeats(e: Election): Partial<Record<FamilyId, number>> {
  const out: Partial<Record<FamilyId, number>> = {};
  for (const r of e.rows) if (r.seats != null) out[r.family] = (out[r.family] ?? 0) + r.seats;
  return out;
}
/** Parells general–municipal que fa servir el model (generals més properes a cada municipal). */
export const PAIRS: [string, string][] = [['G2015', 'M2015'], ['G2019A', 'M2019'], ['G2023', 'M2023']];
