import { describe, it, expect } from 'vitest';
import { dhondt } from './dhondt';
import { project, DEFAULT_PARAMS, PRESETS, inputFromElection, gapToSeats, rankOf, type ModelParams } from './model';
import { simulate, DEFAULT_SIM, sumSeats, altMajority } from './simulate';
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
const V23 = 90069; // vàlids municipals 2023 (candidatures + blanc)

describe("D'Hondt amb casos coneguts", () => {
  it('reprodueix el ple de 2023 (PP 18, PSC 4, ERC 2, Comuns 2, Guanyem 1)', () => {
    expect(seatsByFamily('M2023')).toEqual({ PP: 18, PSC: 4, ERC: 2, COM: 2, GBE: 1 });
  });
  it('reprodueix els plens de 2019 i 2015', () => {
    expect(seatsByFamily('M2019')).toEqual({ PP: 11, GER: 7, PSC: 6, COM: 2, JUN: 1 });
    expect(seatsByFamily('M2015')).toEqual({ PP: 10, GBE: 5, PSC: 4, ERC: 3, JUN: 2, COM: 2, CS: 1 });
  });
  it.each(['M2015', 'M2019', 'M2023'])('reprodueix el ple oficial %s llista per llista', (id) => {
    const e = byId(id), en = entriesOf(id), r = dhondt(en, e.blank ?? 0, SEATS_2023);
    e.rows.forEach((row, i) => expect(r.seats[`${row.label}#${i}`] ?? 0).toBe(row.seats));
  });
  it('Junts 2023 (4,76%) queda per sota de la barrera', () => {
    const e = byId('M2023'), r = dhondt(entriesOf('M2023'), e.blank ?? 0, SEATS_2023);
    expect(r.excluded.some((x) => x.startsWith('Junts'))).toBe(true);
    expect(r.threshold).toBeCloseTo(0.05 * V23, 6);
  });
  it('totes les eleccions són oficials i quadren vots vàlids exactament (excepte G2015, avís de la font)', () => {
    for (const e of ELECTIONS) {
      expect(e.status).toBe('official');
      if (e.id === 'G2015') continue; // la Generalitat publica 85 vots vàlids més que la suma de candidatures + blanc
      if (e.voters != null && e.null != null) expect(e.rows.reduce((a, r) => a + r.votes, 0) + (e.blank ?? 0)).toBe(e.voters - e.null);
    }
  });
  it('les dades oficials de cada ple sumen 27 i el ple de 2027 és de 27 amb majoria de 14', () => {
    for (const e of ELECTIONS.filter((x) => x.type === 'municipal')) expect(Object.values(familySeats(e)).reduce((a, b) => a + b, 0)).toBe(SEATS_2023);
    expect(SEATS).toBe(27); expect(MAJ).toBe(14);
    expect(dhondt([{ id: 'A', votes: 100 }], 0).seats.A).toBe(27);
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
  Object.assign(neutral.hypotheses, { candidateEffect: 0, ppEffect: 0, pscReturn: 0, sabaterVotes: 0, podemInErc: 0, cupVotesInErc: 0, localLists: (100 * 1187) / V23, gbeShare: (100 * 5499) / V23 });
  neutral.families.CS.runs = true; neutral.families.AC.runs = false;
  const G23 = inputFromElection('G2023');

  it('amb el 23J i sense hipòtesis, torna exactament les municipals de 2023', () => {
    const r = project(G23, neutral);
    expect(r.shares.PP!).toBeCloseTo((100 * 50163) / V23, 6);
    expect(r.shares.PSC!).toBeCloseTo((100 * 13164) / V23, 6);
    expect(r.shares.ERC!).toBeCloseTo((100 * 6848) / V23, 6);
    expect(r.shares.COM!).toBeCloseTo((100 * 6301) / V23, 6);
    expect(r.shares.GBE!).toBeCloseTo((100 * 5499) / V23, 6);
    expect(r.shares.JUN!).toBeCloseTo((100 * 4291) / V23, 6);
    expect(r.shares.VOX!).toBeCloseTo((100 * 1210) / V23, 6);
    expect(r.shares.CS!).toBeCloseTo((100 * 266) / V23, 6);
    expect(r.shares.CUP).toBeUndefined();
    expect(r.seats).toMatchObject({ PP: 18, PSC: 4, ERC: 2, COM: 2, GBE: 1, JUN: 0, VOX: 0, CS: 0 });
  });
  it('els percentatges (amb blanc) sumen 100', () => {
    const r = project(G23);
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
  });
  it('β: amb +10 punts d\'ERC a les generals, ERC puja 10 × β abans de renormalitzar', () => {
    const p = JSON.parse(JSON.stringify(neutral));
    const i = { ...G23, candidates: G23.candidates.map((c) => (c.family === 'ERC' ? { ...c, votes: c.votes + 9859 } : c)) }; // ≈ +10 punts sobre 98.590
    const r = project(i, p), b = project(G23, p);
    expect(r.steps[1].v - b.steps[1].v).toBeGreaterThan(0.3 * 8); expect(r.steps[1].v - b.steps[1].v).toBeLessThan(0.3 * 10.5);
  });
  it('Aliança arriba exactament al % fixat, conserva el total i pren sobretot de Junts i ERC en proporció', () => {
    const p = JSON.parse(JSON.stringify(neutral)); p.families.AC.runs = true; p.hypotheses.acShare = 6;
    const r = project(G23, p), n = project(G23, neutral);
    expect(r.shares.AC!).toBeCloseTo(6, 6);
    expect(Object.values(r.shares).reduce((a, b) => a + (b ?? 0), 0) + r.blank).toBeCloseTo(100, 6);
    const lost = (f: 'JUN' | 'PSC' | 'ERC') => 1 - r.shares[f]! / n.shares[f]!;
    expect(lost('JUN')).toBeGreaterThan(lost('ERC')); expect(lost('ERC')).toBeGreaterThan(lost('PSC'));
  });
  it('el retorn al PSC passa exactament els punts indicats del PP al PSC', () => {
    const a = project(G23, neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.pscReturn = 3.5;
    const b = project(G23, p);
    expect(a.shares.PP! - b.shares.PP!).toBeCloseTo(3.5, 6);
    expect(b.shares.PSC! - a.shares.PSC!).toBeCloseTo(3.5, 6);
    expect(b.shares.ERC!).toBeCloseTo(a.shares.ERC!, 9);
  });
  it('el relleu de Sabater passa exactament els vots indicats de Guanyem a ERC', () => {
    const a = project(G23, neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.sabaterVotes = 2500;
    const b = project(G23, p), pts = (100 * 2500) / b.municipalValid;
    expect(b.shares.ERC! - a.shares.ERC!).toBeCloseTo(pts, 6);
    expect(a.shares.GBE! - b.shares.GBE!).toBeCloseTo(pts, 6);
    expect(b.shares.PSC!).toBeCloseTo(a.shares.PSC!, 9);
    p.hypotheses.sabaterVotes = 1e6; // mai més del que té Guanyem
    expect(project(G23, p).shares.GBE ?? 0).toBeCloseTo(0, 6);
  });
  it("l'efecte Montornès suma a ERC el que treu de PSC, Comuns i Guanyem", () => {
    const a = project(G23, neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.candidateEffect = 2;
    const b = project(G23, p);
    expect(b.shares.ERC! - a.shares.ERC!).toBeCloseTo(2, 6);
    expect(a.shares.PSC! + a.shares.COM! + a.shares.GBE! - b.shares.PSC! - b.shares.COM! - b.shares.GBE!).toBeCloseTo(2, 6);
    expect(b.shares.PP!).toBeCloseTo(a.shares.PP!, 6);
  });
  it("l'efecte Albiol negatiu treu punts al PP i els reparteix en proporció", () => {
    const a = project(G23, neutral);
    const p = JSON.parse(JSON.stringify(neutral)); p.hypotheses.ppEffect = -10;
    const b = project(G23, p);
    expect(a.shares.PP! - b.shares.PP!).toBeCloseTo(10, 6);
    expect(b.shares.ERC! / a.shares.ERC!).toBeCloseTo(b.shares.PSC! / a.shares.PSC!, 6);
    // Amb el 45,7% el PP encara té 14 regidors: Junts, Vox i Cs queden sota el 5% i el seu vot no reparteix escons.
    expect(b.seats.PP).toBe(MAJ);
  });
  it('no aplica els ajustos del 29N a les eleccions històriques, i sí a les introduïdes', () => {
    const a = project(G23);
    const p = JSON.parse(JSON.stringify(DEFAULT_PARAMS)); p.hypotheses.podemInErc = 0; p.hypotheses.cupVotesInErc = 0;
    expect(project(G23, p).shares.ERC).toBeCloseTo(a.shares.ERC!, 9);
    const live = { ...G23, historical: false };
    expect(project(live).generalShares.ERC).toBeCloseTo(a.generalShares.ERC!, 9);
    expect(project(live).steps[1].v).toBeLessThan(project(live, p).steps[1].v);
  });
  it('CUP i Cs no es presenten: no tenen vot municipal', () => {
    const r = project(G23);
    expect(r.shares.CUP).toBeUndefined(); expect(r.shares.CS).toBeUndefined(); expect(r.shares.GER).toBeUndefined();
  });
  it('ERC és la tercera força el 2023 i la distància al regidor següent és coherent', () => {
    const r = project(G23, neutral);
    expect(rankOf(r.shares)).toMatchObject({ rank: 3, ahead: 'PSC', behind: 'COM' });
    const g = gapToSeats(r.shares, r.blank, 3)!;
    expect(g).toBeGreaterThan(0); expect(g).toBeLessThan(5);
    expect(gapToSeats(r.shares, r.blank, 2)!).toBeLessThanOrEqual(0);
    expect(gapToSeats(r.shares, r.blank, 1)!).toBeCloseTo(5 - r.shares.ERC!, 1); // per sota del 5% es perd tot
  });
  it('els escenaris guardats són vàlids', () => {
    for (const s of PRESETS) expect(project(G23, s.params).seats.PP).toBeGreaterThan(0);
  });
});

describe('Simulació', () => {
  it('és reproduïble amb la mateixa llavor', () => {
    const sp = { ...DEFAULT_SIM, n: 300 };
    expect(simulate(inputFromElection('G2023'), DEFAULT_PARAMS, sp)).toEqual(simulate(inputFromElection('G2023'), DEFAULT_PARAMS, sp));
  });
  it('la distribució suma el nombre de simulacions i els percentatges són coherents', () => {
    const r = simulate(inputFromElection('G2023'), DEFAULT_PARAMS, { ...DEFAULT_SIM, n: 300 });
    expect(Object.values(r.focusSeatsHist).reduce((a, b) => a + b, 0)).toBe(300);
    for (const v of [r.govMajShare, r.altShare, r.barrierShare, r.secondShare, r.aheadRivalShare, ...Object.values(r.coalitions)]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    expect(r.govMajShare + r.altShare).toBeLessThanOrEqual(100); // no poden coincidir: 14 + 14 > 27
    expect(r.barrierShare).toBeCloseTo((100 * (r.focusSeatsHist[0] ?? 0)) / 300, 6);
  });
  it('suma els escons de les coalicions i detecta la majoria alternativa', () => {
    expect(sumSeats({ PSC: 7, ERC: 3, COM: 2, GBE: 2 }, ['PSC', 'ERC', 'COM', 'GBE'])).toBe(14);
    expect(altMajority({ PSC: 7, ERC: 3, COM: 2, GBE: 2, PP: 13 })).toBe(true);
    expect(altMajority({ PSC: 7, ERC: 3, COM: 2, GBE: 1, PP: 14 })).toBe(false);
  });
});

describe('Validació de dades', () => {
  it('detecta votants per sobre del cens', () => {
    expect(checkInput({ census: 100, blank: 0, null: 0, candidates: [{ name: 'A', votes: 200 }] }).some((w) => w.level === 'error')).toBe(true);
  });
  it('llegeix CSV amb punt de milers i files especials', () => {
    const c = parseCsv('cens;155.900\nblanc;820\nnuls;640\nERC + Podem;11.300\nPSC;38100');
    expect(c).toEqual({ census: 155900, blank: 820, null: 640, rows: [{ name: 'ERC + Podem', votes: 11300 }, { name: 'PSC', votes: 38100 }] });
  });
  it('valida el format JSON', () => {
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [] }).success).toBe(false);
    expect(ResultsFileSchema.safeParse({ blank: 1, null: 1, candidates: [{ name: 'ERC', family: 'ERC', votes: 10 }] }).success).toBe(true);
  });
});
