import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, inputFromElection, gapToMajority, type ModelParams } from './model';
import { simulate, DEFAULT_SIM } from './simulate';
import { checkInput, parseCsv, ResultsFileSchema } from './validate';
import { byId, familySeats, ELECTIONS } from '../data/elections';

const entriesOf = (id: string) => byId(id).rows.map((r, i) => ({ id: `${r.label}#${i}`, votes: r.votes, fam: r.family }));
const seatsByFamily = (id: string) => {
  const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0);
  const out: Record<string, number> = {};
  en.forEach((x) => { if (r.seats[x.id]) out[x.fam] = (out[x.fam] ?? 0) + r.seats[x.id]; });
  return out;
};

describe("D'Hondt amb casos coneguts", () => {
  it('reprodueix el ple de 2023 (13-4-3-2-2-1)', () => {
    expect(seatsByFamily('M2023')).toEqual({ PSC: 13, ERC: 4, JUN: 3, PRI: 2, PP: 2, VOX: 1 });
  });
  it.each(['M2015', 'M2019', 'M2023'])('reprodueix el ple oficial %s llista per llista', (id) => {
    const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0);
    e.rows.forEach((row, i) => expect(r.seats[`${row.label}#${i}`] ?? 0).toBe(row.seats));
  });
  it('totes les eleccions són oficials i quadren vots vàlids (±25)', () => {
    for (const e of ELECTIONS) {
      expect(e.status).toBe('official');
      if (e.voters != null && e.null != null) {
        // La font de participació i la de vots poden diferir en unes desenes de vots (generals 2015: 20).
        const d = e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0) - (e.voters - e.null);
        expect(Math.abs(d)).toBeLessThanOrEqual(25);
      }
    }
  });
  it('les dades oficials de cada ple sumen 25', () => {
    for (const e of ELECTIONS.filter((x) => x.type === 'municipal')) expect(Object.values(familySeats(e)).reduce((a, b) => a + b, 0)).toBe(25);
  });
  it('assigna sempre 25 escons si hi ha candidatures elegibles', () => {
    const r = dhondt([{ id: 'A', votes: 1000 }, { id: 'B', votes: 300 }], 10);
    expect(r.seats.A + r.seats.B).toBe(25);
  });
  it('aplica la barrera del 5% sobre vàlids, blanc inclòs', () => {
    // C té el 5,0% dels vots a candidatures però el 4,9% dels vàlids (amb blanc): queda fora
    const r = dhondt([{ id: 'A', votes: 600 }, { id: 'B', votes: 350 }, { id: 'C', votes: 50 }], 20);
    expect(r.excluded).toContain('C');
    expect(r.seats.C).toBe(0);
  });
  it('desempata per vots totals i, si cal, alfabèticament', () => {
    const r = dhondt([{ id: 'B', votes: 200 }, { id: 'A', votes: 100 }], 0, 3);
    // quocients: B 200, B 100, A 100 → el 2n i 3r escó empaten a 100; guanya B pel total de vots
    expect(r.quotients[1].id).toBe('B');
    const t = dhondt([{ id: 'B', votes: 100 }, { id: 'A', votes: 100 }], 0, 1);
    expect(t.quotients[0].id).toBe('A');
  });
  it('sense vots no assigna escons', () => {
    const r = dhondt([{ id: 'A', votes: 0 }], 0);
    expect(r.seats.A).toBe(0);
  });
});

describe('Model exploratori', () => {
  const neutral: ModelParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
  neutral.hypotheses.candidateEffect = 0; neutral.hypotheses.podemInErc = 0; neutral.hypotheses.cupVotesInErc = 0;
  neutral.hypotheses.localLists = (100 * 1155) / 22519; neutral.hypotheses.priShare = (100 * 1519) / 22519;
  neutral.families.CS.runs = true; neutral.families.AC.runs = false;
  Object.assign(neutral.hypotheses, { acFromPRI: 0, acFromJUN: 0, acFromPSC: 0, voxFromPSC: 0, voxFromOthers: 0 });

  it('amb el 23J i sense hipòtesis, torna exactament les municipals de 2023', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(r.shares.PSC!).toBeCloseTo((100 * 9241) / 22519, 6);
    expect(r.shares.ERC!).toBeCloseTo((100 * 2726) / 22519, 6);
    expect(r.shares.CUP!).toBeCloseTo((100 * 1102) / 22519, 6);
    expect(r.seats).toMatchObject({ PSC: 13, ERC: 4, JUN: 3, PRI: 2, PP: 2, VOX: 1 });
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(inputFromElection('G2023'));
    const s = Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank;
    expect(s).toBeCloseTo(100, 6);
  });
  it("l'efecte Barnusell suma al PSC el que treu d'ERC i Junts", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.candidateEffect = 2;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.PSC! - a.shares.PSC!).toBeCloseTo(2, 6);
    expect(a.shares.ERC! + a.shares.JUN! - b.shares.ERC! - b.shares.JUN!).toBeCloseTo(2, 6);
  });
  it("no aplica els ajustos del 29N a les eleccions històriques", () => {
    const a = project(inputFromElection('G2023'));
    const p = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.podemInErc = 0; p.hypotheses.cupVotesInErc = 0;
    expect(project(inputFromElection('G2023'), p).shares.ERC).toBeCloseTo(a.shares.ERC!, 9);
  });
  it('un espai sense candidatura al 29N (CUP) es manté al nivell de 2023', () => {
    const i = inputFromElection('G2023'); i.historical = false; i.candidates = i.candidates.filter((c) => c.family !== 'CUP');
    expect(project(i, neutral).shares.CUP! / project(inputFromElection('G2023'), neutral).shares.CUP!).toBeCloseTo(1, 1);
  });
  it('Primàries i Aliança Catalana entren al repartiment amb el seu percentatge fix', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 6;
    const r = project(inputFromElection('G2023'), p);
    expect(r.seats.PRI).toBeGreaterThan(0);
    expect(r.seats.AC).toBeGreaterThan(0);
  });
  it("les transferències a AC i Vox conserven el total i surten d'on diuen", () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 2;
    const a = project(inputFromElection('G2023'), p);
    Object.assign(p.hypotheses, { acFromPRI: 50, acFromJUN: 25, acFromPSC: 1, voxFromPSC: 1, voxFromOthers: 0 });
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.PRI!).toBeCloseTo(a.shares.PRI! / 2, 6);
    expect(b.shares.JUN!).toBeCloseTo(a.shares.JUN! * 0.75, 6);
    expect(a.shares.PSC! - b.shares.PSC!).toBeCloseTo(2, 6);
    expect(b.shares.AC! - a.shares.AC!).toBeCloseTo(a.shares.PRI! / 2 + a.shares.JUN! / 4 + 1, 6);
    const tot = (r: typeof a) => Object.values(r.shares).reduce((x, y) => x + (y ?? 0), 0);
    expect(tot(b)).toBeCloseTo(tot(a), 6);
  });
  it('la distància a la majoria és coherent amb els escons', () => {
    const r = project(inputFromElection('G2023'), neutral);
    const g = gapToMajority(r.shares, r.blank)!;
    expect(g).toBeLessThanOrEqual(0); // el 2023 ja té 13 regidors: marge negatiu
    expect(g).toBeGreaterThan(-6);
  });
});

describe('Simulació', () => {
  it('és reproduïble amb la mateixa llavor', () => {
    const i = inputFromElection('G2023'), sp = { ...DEFAULT_SIM, n: 300 };
    expect(simulate(i, DEFAULT_PARAMS, sp)).toEqual(simulate(i, DEFAULT_PARAMS, sp));
  });
  it("la distribució suma el nombre de simulacions", () => {
    const r = simulate(inputFromElection('G2023'), DEFAULT_PARAMS, { ...DEFAULT_SIM, n: 300 });
    expect(Object.values(r.pscSeatsHist).reduce((a, b) => a + b, 0)).toBe(300);
  });
});

describe('Validació de dades', () => {
  it('detecta votants per sobre del cens', () => {
    expect(checkInput({ census: 100, blank: 0, null: 0, candidates: [{ name: 'A', votes: 200 }] }).some((w) => w.level === 'error')).toBe(true);
  });
  it('llegeix CSV amb punt de milers i files especials', () => {
    const c = parseCsv('cens;49.800\nblanc;330\nnuls;260\nPSC;13.100\nPP;7000');
    expect(c).toEqual({ census: 49800, blank: 330, null: 260, rows: [{ name: 'PSC', votes: 13100 }, { name: 'PP', votes: 7000 }] });
  });
  it('valida el format JSON', () => {
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [] }).success).toBe(false);
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [{ name: 'PSC', family: 'PSC', votes: 10 }] }).success).toBe(true);
  });
});
