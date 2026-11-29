import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, inputFromElection, gapToSeats, leadOverSecond, type ModelParams } from './model';
import { simulate, DEFAULT_SIM, sumSeats } from './simulate';
import { checkInput, parseCsv, ResultsFileSchema } from './validate';
import { byId, familySeats, ELECTIONS } from '../data/elections';
import { SEATS, SEATS_2023, MAJ } from '../data/families';

const entriesOf = (id: string) => byId(id).rows.map((r, i) => ({ id: `${r.label}#${i}`, votes: r.votes, fam: r.family }));
const seatsByFamily = (id: string, seats = SEATS_2023) => {
  const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0, seats);
  const out: Record<string, number> = {};
  en.forEach((x) => { if (r.seats[x.id]) out[x.fam] = (out[x.fam] ?? 0) + r.seats[x.id]; });
  return out;
};
const V23 = 6053; // vàlids municipals 2023 (candidatures + blanc)

describe("D'Hondt amb casos coneguts", () => {
  it('reprodueix el ple de 2023 (4-4-3-2-2-1-1)', () => {
    expect(seatsByFamily('M2023')).toEqual({ ERC: 4, PSC: 4, JUN: 3, LLI: 2, GDP: 2, VOX: 1, PP: 1 });
  });
  it('reprodueix el ple de 2019 (4-4-3-2-2-1-1) i el de 2015 (5-4-2-2-2-1-1)', () => {
    expect(seatsByFamily('M2019')).toEqual({ JUN: 4, ERC: 4, PSC: 3, CS: 2, GDP: 2, LLI: 1, PP: 1 });
    expect(seatsByFamily('M2015')).toEqual({ JUN: 5, ERC: 4, PSC: 2, PP: 2, GDP: 2, CS: 1, LOC: 1 });
  });
  it.each(['M2015', 'M2019', 'M2023'])('reprodueix el ple oficial %s llista per llista', (id) => {
    const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0, SEATS_2023);
    e.rows.forEach((row, i) => expect(r.seats[`${row.label}#${i}`] ?? 0).toBe(row.seats));
  });
  it('amb els vots de 2023 en un ple de 21: 5-5-3-2-2-2-2', () => {
    expect(seatsByFamily('M2023', SEATS)).toEqual({ ERC: 5, PSC: 5, JUN: 3, LLI: 2, GDP: 2, VOX: 2, PP: 2 });
  });
  it('Cs 2023 (1,70%) queda per sota de la barrera', () => {
    const e = byId('M2023'), r = dhondt(entriesOf('M2023'), e.blank ?? 0, SEATS_2023);
    expect(r.excluded.some((x) => x.startsWith('Ciutadans'))).toBe(true);
  });
  it('totes les eleccions són oficials i quadren vots vàlids exactament', () => {
    for (const e of ELECTIONS) {
      expect(e.status).toBe('official');
      if (e.voters != null && e.null != null) expect(e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0)).toBe(e.voters - e.null);
    }
  });
  it('les dades oficials de cada ple sumen 17', () => {
    for (const e of ELECTIONS.filter((x) => x.type === 'municipal')) expect(Object.values(familySeats(e)).reduce((a, b) => a + b, 0)).toBe(SEATS_2023);
  });
  it('el ple de 2027 és de 21 i la majoria, 11', () => {
    expect(SEATS).toBe(21); expect(MAJ).toBe(11);
    const r = dhondt([{ id: 'A', votes: 100 }], 0);
    expect(r.seats.A).toBe(21);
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
  Object.assign(neutral.hypotheses, { candidateEffect: 0, podemInErc: 0, cupVotesInErc: 0, gdpToAC: 0, localLists: 0, lliShare: (100 * 623) / V23 });
  neutral.families.GDP.runs = true; neutral.families.CS.runs = true; neutral.families.AC.runs = false;

  it('amb el 23J i sense hipòtesis, torna exactament les municipals de 2023', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(r.shares.ERC!).toBeCloseTo((100 * 1437) / V23, 6);
    expect(r.shares.PSC!).toBeCloseTo((100 * 1316) / V23, 6);
    expect(r.shares.JUN!).toBeCloseTo((100 * 894) / V23, 6);
    expect(r.shares.GDP!).toBeCloseTo((100 * 584) / V23, 6);
    expect(r.shares.CS!).toBeCloseTo((100 * 103) / V23, 6);
    expect(r.shares.COM).toBeUndefined();
    expect(r.seats).toMatchObject({ ERC: 5, PSC: 5, JUN: 3, LLI: 2, GDP: 2, VOX: 2, PP: 2, CS: 0 });
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(inputFromElection('G2023'));
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
  });
  it('sense Gent del Poble, el seu vot va a ERC, PSC, Junts i Lliures en proporció al vot', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.GDP.runs = false;
    const a = project(inputFromElection('G2023'), neutral), b = project(inputFromElection('G2023'), p);
    expect(b.shares.GDP).toBeUndefined();
    const four = (x: typeof a) => x.shares.ERC! + x.shares.PSC! + x.shares.JUN! + x.shares.LLI!;
    expect(four(b) - four(a)).toBeCloseTo(a.shares.GDP!, 6);
    expect(b.shares.ERC! / a.shares.ERC!).toBeCloseTo(b.shares.PSC! / a.shares.PSC!, 6);
    expect(b.shares.VOX!).toBeCloseTo(a.shares.VOX!, 6);
  });
  it('una part del vot de Gent del Poble va a Aliança', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.GDP.runs = false; p.families.AC.runs = true;
    Object.assign(p.hypotheses, { gdpToAC: 10, acShare: 0 });
    const a = project(inputFromElection('G2023'), neutral), b = project(inputFromElection('G2023'), p);
    expect(b.shares.AC!).toBeCloseTo(a.shares.GDP! * 0.1, 6);
  });
  it('Aliança arriba exactament al % fixat i conserva el total', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 9;
    const r = project(inputFromElection('G2023'), p);
    expect(r.shares.AC!).toBeCloseTo(9, 6);
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
    const n = project(inputFromElection('G2023'), neutral);
    expect(n.shares.LLI! - r.shares.LLI!).toBeGreaterThan(n.shares.PSC! - r.shares.PSC!); // pes Lliures 0,4 > PSC 0,05
  });
  it("l'efecte Plana suma a ERC el que treu de Junts i PSC", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.candidateEffect = 4;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.ERC! - a.shares.ERC!).toBeCloseTo(4, 6);
    expect(a.shares.JUN! + a.shares.PSC! - b.shares.JUN! - b.shares.PSC!).toBeCloseTo(4, 6);
  });
  it('no aplica els ajustos del 29N a les eleccions històriques', () => {
    const a = project(inputFromElection('G2023'));
    const p = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.podemInErc = 0; p.hypotheses.cupVotesInErc = 0;
    expect(project(inputFromElection('G2023'), p).shares.ERC).toBeCloseTo(a.shares.ERC!, 9);
  });
  it('Comuns i CUP no afegeixen vot municipal (ràtio 0)', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.COM.runs = true; p.families.CUP.runs = true;
    const r = project(inputFromElection('G2023'), p);
    expect(r.shares.COM).toBeUndefined(); expect(r.shares.CUP).toBeUndefined();
  });
  it('ERC és primera força el 2023 per 2 punts i la distància al regidor següent és coherent', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(leadOverSecond(r.shares)).toMatchObject({ second: 'PSC' });
    expect(leadOverSecond(r.shares).lead).toBeCloseTo((100 * (1437 - 1316)) / V23, 6);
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
    expect(sumSeats({ ERC: 5, JUN: 3, LLI: 2 }, ['ERC', 'JUN', 'LLI'])).toBe(10);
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
