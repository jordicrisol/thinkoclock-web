import type { FamilyId } from './families';
import official from './official.json';
import sections from './sections.json';
import sections26 from './sections-2026.json';

export type ElectionType = 'municipal' | 'general' | 'parlament';
export type DataStatus = 'official' | 'partial' | 'estimated';

export interface ElectionRow { label: string; short?: string; family: FamilyId; votes: number; seats?: number; approx?: boolean }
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

/** Resultats oficials de la Generalitat (agent de dades: _dades-electorals). Generat per scripts/import_dossier.py.
 *  A Manresa totes les convocatòries, també les generals 2023, surten d'aquesta font (sense vot exterior). */
const OFFICIAL = (official as unknown as Election[]).map((e) => ({ ...e, notes: e.notes ?? undefined }));

export const ELECTIONS: Election[] = OFFICIAL.filter((e) => e.type !== 'parlament').sort((a, b) => a.date.localeCompare(b.date));
export const PARLAMENT: Election[] = OFFICIAL.filter((e) => e.type === 'parlament');

/** Resultats per secció censal (districte-secció) de 2019, 2023 i 2024: 52 seccions, les mateixes codificacions de 2019 a 2024. */
export interface SectionResult { census: number; voters: number; null: number; blank: number; votes: Partial<Record<FamilyId, number>> }
/** Generals del 29N (2026) per secció: recompte per mesa del Congrés (circumscripció de Barcelona), sumat per districte-secció. Seccionat de 2026. */
export const SECTIONS = { ...sections, ...sections26 } as unknown as Record<'M2019' | 'M2023' | 'G2023' | 'P2024' | 'G2026', Record<string, SectionResult>>;

export const ALL_ELECTIONS = [...ELECTIONS, ...PARLAMENT].sort((a, b) => a.date.localeCompare(b.date));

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
