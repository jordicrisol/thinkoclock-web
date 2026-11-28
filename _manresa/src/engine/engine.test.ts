import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, inputFromElection, gapToSeats, leadOverSecond, type ModelParams } from './model';
import { simulate, DEFAULT_SIM, sumSeats } from './simulate';
import { checkInput, parseCsv, ResultsFileSchema } from './validate';
import { byId, familySeats, ELECTIONS } from '../data/elections';

const entriesOf = (id: string) => byId(id).rows.map((r, i) => ({ id: `${r.label}#${i}`, votes: r.votes, fam: r.family }));
const seatsByFamily = (id: string) => {
  const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0);
  const out: Record<string, number> = {};
  en.forEach((x) => { if (r.seats[x.id]) out[x.fam] = (out[x.fam] ?? 0) + r.seats[x.id]; });
  return out;
};
const V23 = 24967; // vàlids municipals 2023 (candidatures + blanc)

describe("D'Hondt amb casos coneguts", () => {
  it('reprodueix el ple de 2023 (7-6-4-3-2-2-1)', () => {
    expect(seatsByFamily('M2023')).toEqual({ ERC: 7, JUN: 6, PSC: 4, CUP: 3, IMP: 2, FNC: 2, VOX: 1 });
  });
  it('reprodueix el ple de 2019 (8-8-4-3-2) i el de 2015 (9-7-3-3-2-1)', () => {
    expect(seatsByFamily('M2019')).toEqual({ ERC: 8, JUN: 8, PSC: 4, CUP: 3, CS: 2 });
    expect(seatsByFamily('M2015')).toEqual({ JUN: 9, ERC: 7, CUP: 3, PSC: 3, CS: 2, LOC: 1 });
  });
  it.each(['M2015', 'M2019', 'M2023'])('reprodueix el ple oficial %s llista per llista', (id) => {
    const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0);
    e.rows.forEach((row, i) => expect(r.seats[`${row.label}#${i}`] ?? 0).toBe(row.seats));
  });
  it('el PP de 2023 (4,77%) queda per sota de la barrera', () => {
    const e = byId('M2023'), r = dhondt(entriesOf('M2023'), e.blank ?? 0);
    expect(r.excluded.some((x) => x.startsWith('Partido Popular'))).toBe(true);
  });
  it('totes les eleccions són oficials i quadren vots vàlids (±25)', () => {
    for (const e of ELECTIONS) {
      expect(e.status).toBe('official');
      if (e.voters != null && e.null != null) {
        const d = e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0) - (e.voters - e.null);
        expect(Math.abs(d)).toBeLessThanOrEqual(25);
      }
    }
  });
  it('les dades oficials de cada ple sumen 25', () => {
    for (const e of ELECTIONS.filter((x) => x.type === 'municipal')) expect(Object.values(familySeats(e)).reduce((a, b) => a + b, 0)).toBe(25);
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
  Object.assign(neutral.hypotheses, { candidateEffect: 0, podemInErc: 0, cupVotesInErc: 0, fncToJUN: 0, fncToAC: 0, localLists: 0, impShare: (100 * 2183) / V23 });
  neutral.families.COM.runs = true; neutral.families.CS.runs = true; neutral.families.AC.runs = false;

  it('amb el 23J i sense hipòtesis, torna exactament les municipals de 2023', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(r.shares.ERC!).toBeCloseTo((100 * 5928) / V23, 6);
    expect(r.shares.JUN!).toBeCloseTo((100 * 5001) / V23, 6);
    expect(r.shares.FNC!).toBeCloseTo((100 * 1618) / V23, 6);
    expect(r.shares.COM!).toBeCloseTo((100 * 918) / V23, 6);
    expect(r.seats).toMatchObject({ ERC: 7, JUN: 6, PSC: 4, CUP: 3, IMP: 2, FNC: 2, VOX: 1, PP: 0 });
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(inputFromElection('G2023'));
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
  });
  it('sense Comuns, el seu vot va a ERC, PSC i Fem-CUP i a cap altre espai', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.COM.runs = false;
    const a = project(inputFromElection('G2023'), neutral), b = project(inputFromElection('G2023'), p);
    expect(b.shares.COM).toBeUndefined();
    expect(b.shares.ERC! + b.shares.PSC! + b.shares.CUP! - a.shares.ERC! - a.shares.PSC! - a.shares.CUP!).toBeCloseTo(a.shares.COM!, 6);
    expect(b.shares.JUN!).toBeCloseTo(a.shares.JUN!, 6);
  });
  it('el vot del FNC es reparteix entre Junts, Aliança i el FNC segons les hipòtesis', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 0;
    Object.assign(p.hypotheses, { fncToJUN: 40, fncToAC: 45 });
    const a = project(inputFromElection('G2023'), neutral), b = project(inputFromElection('G2023'), p);
    expect(b.shares.FNC!).toBeCloseTo(a.shares.FNC! * 0.15, 6);
    expect(b.shares.JUN! - a.shares.JUN!).toBeCloseTo(a.shares.FNC! * 0.4, 6);
    expect(b.shares.AC!).toBeCloseTo(a.shares.FNC! * 0.45, 6);
  });
  it("Aliança arriba exactament al % fixat i conserva el total", () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 14;
    const r = project(inputFromElection('G2023'), p);
    expect(r.shares.AC!).toBeCloseTo(14, 6);
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
    const n = project(inputFromElection('G2023'), neutral);
    expect(r.shares.CUP!).toBeCloseTo(n.shares.CUP!, 6); // pes 0: Fem-CUP no hi perd vot
  });
  it("l'efecte Aloy suma a ERC el que treu de Junts i PSC", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.candidateEffect = 2;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.ERC! - a.shares.ERC!).toBeCloseTo(2, 6);
    expect(a.shares.JUN! + a.shares.PSC! - b.shares.JUN! - b.shares.PSC!).toBeCloseTo(2, 6);
  });
  it('no aplica els ajustos del 29N a les eleccions històriques', () => {
    const a = project(inputFromElection('G2023'));
    const p = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.podemInErc = 0; p.hypotheses.cupVotesInErc = 0;
    expect(project(inputFromElection('G2023'), p).shares.ERC).toBeCloseTo(a.shares.ERC!, 9);
  });
  it('un espai sense candidatura al 29N (CUP) es manté al nivell de 2023', () => {
    const i = inputFromElection('G2023'); i.historical = false; i.candidates = i.candidates.filter((c) => c.family !== 'CUP');
    expect(project(i, neutral).shares.CUP! / project(inputFromElection('G2023'), neutral).shares.CUP!).toBeCloseTo(1, 1);
  });
  it('ERC és primera força el 2023 per 3,7 punts i la distància al regidor següent és coherent', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(leadOverSecond(r.shares).lead).toBeCloseTo((100 * (5928 - 5001)) / V23, 6);
    const g = gapToSeats(r.shares, r.blank, 8)!;
    expect(g).toBeGreaterThan(0); expect(g).toBeLessThan(4);
    expect(gapToSeats(r.shares, r.blank, 7)!).toBeLessThanOrEqual(0);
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
    expect(sumSeats({ ERC: 7, PSC: 4, IMP: 2 }, ['ERC', 'PSC', 'IMP'])).toBe(13);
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
