import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, inputFromElection, gapToSeats, leadOverSecond, type ModelParams } from './model';
import { simulate, DEFAULT_SIM, sumSeats } from './simulate';
import { checkInput, parseCsv, ResultsFileSchema } from './validate';
import { byId, familySeats, ELECTIONS } from '../data/elections';
import { SEATS, SEATS_2023, MAJ, type FamilyId } from '../data/families';

const entriesOf = (id: string) => byId(id).rows.map((r, i) => ({ id: `${r.label}#${i}`, votes: r.votes, fam: r.family }));
const seatsByFamily = (id: string, seats = SEATS_2023) => {
  const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0, seats);
  const out: Record<string, number> = {};
  en.forEach((x) => { if (r.seats[x.id]) out[x.fam] = (out[x.fam] ?? 0) + r.seats[x.id]; });
  return out;
};
const V23 = 36056; // vàlids municipals 2023 (candidatures + blanc)
const LOC23 = 1427 + 713 + 612; // Reus en Moviment, Entre Veïns, Valents

describe("D'Hondt amb casos coneguts", () => {
  it('reprodueix el ple de 2023 (8-5-5-3-2-2-2)', () => {
    expect(seatsByFamily('M2023')).toEqual({ PSC: 8, ERC: 5, JUN: 5, VOX: 3, ARA: 2, PP: 2, CUP: 2 });
  });
  it('reprodueix el ple de 2019 (7-6-6-3-3-2) i el de 2015 (7-6-4-4-2-2-2)', () => {
    expect(seatsByFamily('M2019')).toEqual({ JUN: 7, ERC: 6, PSC: 6, CS: 3, CUP: 3, ARA: 2 });
    expect(seatsByFamily('M2015')).toEqual({ JUN: 7, CUP: 6, CS: 4, PSC: 4, ERC: 2, PP: 2, ARA: 2 });
  });
  it.each(['M2015', 'M2019', 'M2023'])('reprodueix el ple oficial %s llista per llista', (id) => {
    const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0, SEATS_2023);
    e.rows.forEach((row, i) => expect(r.seats[`${row.label}#${i}`] ?? 0).toBe(row.seats));
  });
  it('Reus en Moviment 2023 (3,96%) i Cs (1,13%) queden per sota de la barrera', () => {
    const e = byId('M2023'), r = dhondt(entriesOf('M2023'), e.blank ?? 0, SEATS_2023);
    expect(r.excluded.length).toBeGreaterThanOrEqual(5);
  });
  it('totes les eleccions són oficials i quadren vots vàlids exactament', () => {
    for (const e of ELECTIONS) {
      expect(e.status).toBe('official');
      if (e.voters != null && e.null != null) expect(e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0)).toBe(e.voters - e.null);
    }
  });
  it('les dades oficials de cada ple sumen 27', () => {
    for (const e of ELECTIONS.filter((x) => x.type === 'municipal')) expect(Object.values(familySeats(e)).reduce((a, b) => a + b, 0)).toBe(SEATS_2023);
  });
  it('el ple de 2027 és de 27 i la majoria, 14', () => {
    expect(SEATS).toBe(27); expect(MAJ).toBe(14);
    const r = dhondt([{ id: 'A', votes: 100 }], 0);
    expect(r.seats.A).toBe(27);
  });
  it('aplica la barrera del 5% sobre vàlids, blanc inclòs', () => {
    const r = dhondt([{ id: 'A', votes: 600 }, { id: 'B', votes: 350 }, { id: 'C', votes: 50 }], 20);
    expect(r.excluded).toContain('C');
    expect(r.seats.C).toBe(0);
  });
  it('desempata per vots totals i, si cal, alfabèticament', () => {
    const r = dhondt([{ id: 'B', votes: 200 }, { id: 'A', votes: 100 }], 0, 3);
    expect(r.quotients[1].id).toBe('B');
    const t = dhondt([{ id: 'B', votes: 100 }, { id: 'A', votes: 100 }], 0, 1);
    expect(t.quotients[0].id).toBe('A');
  });
});

describe('Model exploratori', () => {
  const neutral: ModelParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
  Object.assign(neutral.hypotheses, { candidateEffect: 0, cupKeep: 100, podemInErc: 0, cupVotesInErc: 0, localLists: (100 * LOC23) / V23, araShare: (100 * 2986) / V23 });
  neutral.families.CS.runs = true; neutral.families.AC.runs = false;

  it('amb el 23J i sense hipòtesis, torna exactament les municipals de 2023', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(r.shares.ERC!).toBeCloseTo((100 * 5637) / V23, 6);
    expect(r.shares.PSC!).toBeCloseTo((100 * 8648) / V23, 6);
    expect(r.shares.JUN!).toBeCloseTo((100 * 5320) / V23, 6);
    expect(r.shares.ARA!).toBeCloseTo((100 * 2986) / V23, 6);
    expect(r.shares.CUP!).toBeCloseTo((100 * 2136) / V23, 6);
    expect(r.shares.CS!).toBeCloseTo((100 * 406) / V23, 6);
    expect(r.seats).toMatchObject({ PSC: 8, ERC: 5, JUN: 5, VOX: 3, ARA: 2, PP: 2, CUP: 2, CS: 0 });
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(inputFromElection('G2023'));
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
  });
  it('si Cs no es presenta, el seu vot es reparteix en proporció', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.CS.runs = false;
    const a = project(inputFromElection('G2023'), neutral), b = project(inputFromElection('G2023'), p);
    expect(b.shares.CS).toBeUndefined();
    expect(b.shares.ERC! / a.shares.ERC!).toBeCloseTo(b.shares.PSC! / a.shares.PSC!, 6);
  });
  it('Aliança arriba exactament al % fixat, conserva el total i pren més de Junts que del PSC', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 8;
    const r = project(inputFromElection('G2023'), p);
    expect(r.shares.AC!).toBeCloseTo(8, 6);
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
    const n = project(inputFromElection('G2023'), neutral);
    expect(n.shares.JUN! - r.shares.JUN!).toBeGreaterThan(n.shares.PSC! - r.shares.PSC!); // pes Junts 0,35 > PSC 0,05
  });
  it("l'efecte Recasens suma a ERC el que treu de Junts i PSC", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.candidateEffect = 3;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.ERC! - a.shares.ERC!).toBeCloseTo(3, 6);
    expect(a.shares.JUN! + a.shares.PSC! - b.shares.JUN! - b.shares.PSC!).toBeCloseTo(3, 6);
  });
  it('no aplica els ajustos del 29N a les eleccions històriques', () => {
    const a = project(inputFromElection('G2023'));
    const p = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.podemInErc = 0; p.hypotheses.cupVotesInErc = 0;
    expect(project(inputFromElection('G2023'), p).shares.ERC).toBeCloseTo(a.shares.ERC!, 9);
  });
  it('la CUP, sense candidatura al 29N, manté el vot municipal de 2023', () => {
    const i = inputFromElection('G2023'); const live = { ...i, historical: false, candidates: i.candidates.filter((c) => c.family !== 'CUP') };
    const r = project(live, neutral);
    expect(r.shares.CUP!).toBeGreaterThan(5);
  });
  it('el PSC és primera força el 2023 i la distància al regidor següent és coherent', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(leadOverSecond(r.shares)).toMatchObject({ second: 'PSC' });
    expect(leadOverSecond(r.shares).lead).toBeCloseTo((100 * (5637 - 8648)) / V23, 6);
    const g = gapToSeats(r.shares, r.blank, 6)!;
    expect(g).toBeGreaterThan(0); expect(g).toBeLessThan(5);
    expect(gapToSeats(r.shares, r.blank, 5)!).toBeLessThanOrEqual(0);
  });
});

describe('Simulació', () => {
  it('és reproduïble amb la mateixa llavor', () => {
    const i = inputFromElection('G2023'), sp = { ...DEFAULT_SIM, n: 300 };
    expect(simulate(i, DEFAULT_PARAMS, sp)).toEqual(simulate(i, DEFAULT_PARAMS, sp));
  });
  it('la distribució suma el nombre de simulacions i els percentatges són coherents', () => {
    const r = simulate(inputFromElection('G2023'), DEFAULT_PARAMS, { ...DEFAULT_SIM, n: 300 });
    expect(Object.values(r.focusSeatsHist).reduce((a, b) => a + b, 0)).toBe(300);
    for (const v of [r.firstShare, r.mayorShare, ...Object.values(r.coalitions)]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  });
  it('suma els escons de les coalicions', () => {
    expect(sumSeats({ ERC: 5, JUN: 5, ARA: 2 }, ['ERC', 'JUN', 'ARA'])).toBe(12);
  });
});

describe('Validació de dades', () => {
  it('detecta votants per sobre del cens', () => {
    expect(checkInput({ census: 100, blank: 0, null: 0, candidates: [{ name: 'A', votes: 200 }] }).some((w) => w.level === 'error')).toBe(true);
  });
  it('llegeix CSV amb punt de milers i files especials', () => {
    const c = parseCsv('cens;52.500\nblanc;280\nnuls;260\nERC + Podem;5.300\nPSC;9100');
    expect(c).toEqual({ census: 52500, blank: 280, null: 260, rows: [{ name: 'ERC + Podem', votes: 5300 }, { name: 'PSC', votes: 9100 }] });
  });
  it('valida el format JSON', () => {
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [] }).success).toBe(false);
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [{ name: 'ERC', family: 'ERC', votes: 10 }] }).success).toBe(true);
  });
});

describe('hipòtesi CUP (Reus)', () => {
  it('amb el 29N, la CUP queda sense regidors i ERC i Aliança en guanyen un cadascun', () => {
    const C: [string, FamilyId, number][] = [['PSC', 'PSC', 16462], ['PP', 'PP', 9553], ['Vox', 'VOX', 8851], ['ERC + Podem', 'ERC', 11167], ['Junts', 'JUN', 5248], ['Sumar', 'COM', 2261], ['Alhora', 'ALT', 499], ['PACMA', 'ALT', 453], ['Altres', 'ALT', 1389]];
    const input = { historical: false, census: 75085, blank: 591, null: 577, candidates: C.map(([n, f, v], i) => ({ id: String(i), name: n, family: f, votes: v })) };
    const before = project(input, { ...DEFAULT_PARAMS, hypotheses: { ...DEFAULT_PARAMS.hypotheses, cupKeep: 100 } });
    const after = project(input);
    expect(before.seats).toMatchObject({ CUP: 2, ERC: 5 }); expect(before.seats.AC ?? 0).toBe(0);
    expect(after.seats.CUP ?? 0).toBe(0); expect(after.seats).toMatchObject({ ERC: 6, AC: 1, PSC: before.seats.PSC, PP: before.seats.PP, VOX: before.seats.VOX, JUN: before.seats.JUN });
  });
});
