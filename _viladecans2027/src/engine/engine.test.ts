import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, inputFromElection, gapToMajority, teamPreset, TURNOUT_REF, type ModelParams } from './model';
import MOTOR from '../data/motor.json';
import R29N from '../data/resultat29n.json';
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
  it('reprodueix el ple de 2023 (12-5-3-3-2)', () => {
    expect(seatsByFamily('M2023')).toEqual({ PSC: 12, ERC: 5, PP: 3, VOX: 3, COM: 2 });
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

describe('Motor estadístic v2.1', () => {
  const neutral: ModelParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
  neutral.families.CS.runs = true; neutral.families.AC.runs = false; neutral.families.ALH.runs = false;
  neutral.hypotheses.turnoutEffect = 0;
  /** Model S2 pur (el que reprodueix _model en Python): sense mobilització diferencial ni franja de participació. */
  const s2: ModelParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
  s2.hypotheses.turnoutEffect = 0; s2.hypotheses.turnoutBand = 0;
  const in29 = () => ({ ...R29N, candidates: R29N.candidates.map((c, i) => ({ id: String(i), name: c.name, family: c.family as never, votes: c.votes })) });

  it('amb el 23J (sense canvi a les generals) i l\'oferta de 2023, torna exactament les municipals de 2023', () => {
    const r = project(inputFromElection('G2023'), neutral);
    expect(r.shares.PSC!).toBeCloseTo(38.2, 1);
    expect(r.shares.ERC!).toBeCloseTo(18.99, 1);
    expect(r.seats).toMatchObject({ PSC: 12, ERC: 5, PP: 3, VOX: 3, COM: 2 });
  });
  it('prova d\'acceptació: reprodueix la projecció central de _model (Python) amb el 29N', () => {
    const r = project(in29(), s2);
    for (const [f, ref] of Object.entries(MOTOR.referencia)) {
      expect(Math.abs((r.shares[f as never] ?? 0) - ref.pct)).toBeLessThan(0.2);
      expect(r.seats[f] ?? 0).toBe(ref.regidors);
    }
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(inputFromElection('G2023'));
    const s = Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank;
    expect(s).toBeCloseTo(100, 6);
  });
  it("l'efecte alcaldessa suma al PSC el que treu d'ERC, Junts i Comuns", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.olgaEffect = 2;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.PSC! - a.shares.PSC!).toBeCloseTo(2, 6);
    expect(a.shares.ERC! + a.shares.JUN! + a.shares.COM! - b.shares.ERC! - b.shares.JUN! - b.shares.COM!).toBeCloseTo(2, 6);
  });
  it('les hipòtesis de l\'equip estan desactivades per defecte i el preset les activa', () => {
    expect(DEFAULT_PARAMS.hypotheses.olgaEffect).toBe(0);
    const t = teamPreset();
    expect(t.hypotheses.olgaEffect).toBeGreaterThan(0);
    expect(t.families.PSC.beta).toBeLessThan(DEFAULT_PARAMS.families.PSC.beta);
  });
  it("H5: els Comuns perden els punts indicats i la meitat va al PSC", () => {
    const a = project(inputFromElection('G2023'), neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.comWithdrawal = 2;
    const b = project(inputFromElection('G2023'), p);
    expect(b.shares.COM!).toBeLessThan(a.shares.COM! - 1.8);
    expect(b.shares.PSC!).toBeGreaterThan(a.shares.PSC! + 0.9);
    expect(Object.values(b.shares).reduce((x, y) => x + (y ?? 0), 0) + b.blank).toBeCloseTo(100, 6);
    expect(DEFAULT_PARAMS.hypotheses.comWithdrawal).toBe(0);
    expect(teamPreset().hypotheses.comWithdrawal).toBe(1);
    expect(teamPreset().hypotheses.ppGain).toBe(2);
  });
  it('participació per defecte: franja de l\'equip de dades (49–53%)', () => {
    expect(DEFAULT_PARAMS.hypotheses.turnout).toBe(51);
    expect(DEFAULT_PARAMS.hypotheses.turnoutBand).toBe(2);
    expect(DEFAULT_PARAMS.hypotheses.turnoutEffect).toBeGreaterThan(0);
  });
  it('mobilització diferencial: amb menys participació el PSC hi guanya, i en perd amb més', () => {
    const a = project(in29(), s2), b = project(in29());
    const e = DEFAULT_PARAMS.hypotheses.turnoutEffect * (TURNOUT_REF - 51);
    expect(b.shares.PSC! - a.shares.PSC!).toBeCloseTo(e, 6);
    const hi = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); hi.hypotheses.turnout = TURNOUT_REF + 5;
    expect(project(in29(), hi).shares.PSC!).toBeLessThan(a.shares.PSC!);
    const s = Object.values(b.shares).reduce((x, y) => x + (y ?? 0), 0) + b.blank;
    expect(s).toBeCloseTo(100, 6);
  });
  it('la distància a la majoria és coherent amb els escons', () => {
    const r = project(inputFromElection('G2023'), neutral);
    const g = gapToMajority(r.shares, r.blank)!;
    expect(g).toBeGreaterThan(0);
    expect(g).toBeLessThan(6);
  });
});

describe('Simulació', () => {
  it('és reproduïble amb la mateixa llavor', () => {
    const i = inputFromElection('G2023'), sp = { ...DEFAULT_SIM, n: 300 };
    expect(simulate(i, DEFAULT_PARAMS, sp)).toEqual(simulate(i, DEFAULT_PARAMS, sp));
  });
  it('la forquilla del PSC amb el 29N coincideix amb la de _model (±1 regidor)', () => {
    const i = { ...R29N, candidates: R29N.candidates.map((c, k) => ({ id: String(k), name: c.name, family: c.family as never, votes: c.votes })) };
    const p: ModelParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.turnoutEffect = 0; p.hypotheses.turnoutBand = 0;
    const r = simulate(i, p, { ...DEFAULT_SIM, n: 3000 });
    expect(Math.abs(r.forks.PSC!.seats[0] - MOTOR.referencia.PSC.p10)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.forks.PSC!.seats[1] - MOTOR.referencia.PSC.p90)).toBeLessThanOrEqual(1);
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
