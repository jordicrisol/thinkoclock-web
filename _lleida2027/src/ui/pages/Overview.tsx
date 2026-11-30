import { useComputed, M23_SEATS, M23_SEATS_OFFICIAL, M23_SHARES, M23_LEAD, M23_DH } from '../../state/compute';
import { useStore } from '../../state/store';
import { Hemicycle } from '../charts/Hemicycle';
import { MajorityLine, Distribution } from '../charts/Majority';
import { fmt, pct, pts, range, short, useColor } from '../format';
import { sumSeats } from '../../engine/simulate';
import { SEAT_ORDER, FOCUS, COALITIONS, SEATS, MAJ, type FamilyId } from '../../data/families';
import type { Computed } from '../../state/compute';

const ALTB = COALITIONS.find((c) => c.id === 'nopsc')!, RIGHT = COALITIONS.find((c) => c.id === 'right')!;

export function summary(c: Computed, status: string): string[] {
  const p = c.proj.seats[FOCUS] ?? 0, f = c.sim.forks[FOCUS]!, d = p - M23_SEATS_OFFICIAL[FOCUS];
  const out: string[] = [];
  out.push(`${c.live ? `Amb els vots introduïts (${status.toLowerCase()})` : 'Amb la referència del 23J'}, l'estimació central dona <b>${p} regidors al PSC</b> (${pct(c.proj.shares[FOCUS] ?? 0)}) en un ple de ${SEATS}. El 2023 en va treure ${M23_SEATS_OFFICIAL[FOCUS]}: ${d === 0 ? 'els mateixos' : d > 0 ? `${d} més` : `${-d} menys`}. La forquilla va de ${f.seats[0]} a ${f.seats[1]}.`);
  const sh = c.proj.shares as Record<string, number | undefined>;
  const order = Object.keys(sh).filter((k) => k !== 'LOC' && k !== 'ALT').sort((x, y) => (sh[y] ?? 0) - (sh[x] ?? 0));
  const pos = order.indexOf(FOCUS as string) + 1;
  out.push(c.lead.lead > 0
    ? `El PSC seria la <b>llista més votada</b>, amb ${pts(c.lead.lead)} punts (≈${fmt((c.lead.lead / 100) * c.proj.municipalValid)} vots) d'avantatge sobre ${short(c.lead.second)}. El 2023 l'avantatge sobre el PP era de ${pts(M23_LEAD.lead)} punts (5.631 vots). És primer en el ${Math.round(c.sim.firstShare)}% dels escenaris simulats.`
    : `El PSC seria la <b>${pos === 2 ? 'segona' : pos === 3 ? 'tercera' : `${pos}a`} força</b>, a ${pts(-c.lead.lead)} punts (≈${fmt((-c.lead.lead / 100) * c.proj.municipalValid)} vots) de ${short(c.lead.second)}. És primer en el ${Math.round(c.sim.firstShare)}% dels escenaris simulats.`);
  out.push(`${p >= MAJ ? '<b>Majoria absoluta</b> del PSC' : `Sense majoria absoluta (en calen ${MAJ})`}: ho és en el ${Math.round(c.sim.coalitions.psc)}% dels escenaris. PSC + ERC en sumarien ${sumSeats(c.proj.seats, ['PSC', 'ERC'])} (≥ ${MAJ} en el ${Math.round(c.sim.coalitions['psc-erc'])}%) i PSC + Junts, ${sumSeats(c.proj.seats, ['PSC', 'JUN'])} (≥ ${MAJ} en el ${Math.round(c.sim.coalitions['psc-jun'])}%).`);
  out.push(`Sense el PSC, ERC, Junts, Comuns i CUP en sumarien ${sumSeats(c.proj.seats, ALTB.members)} (≥ ${MAJ} en el ${Math.round(c.sim.coalitions.nopsc)}%); Junts, PP, Vox i Aliança, ${sumSeats(c.proj.seats, RIGHT.members)} (≥ ${MAJ} en el ${Math.round(c.sim.coalitions.right)}%). El PSC conserva l'alcaldia sense cap majoria alternativa de referència en el ${Math.round(c.sim.mayorShare)}% dels escenaris.`);
  const enter = (Object.keys(c.proj.seats) as FamilyId[]).filter((k) => c.proj.seats[k] && !M23_SEATS_OFFICIAL[k]);
  const leave = (Object.keys(M23_SEATS_OFFICIAL) as FamilyId[]).filter((k) => M23_SEATS_OFFICIAL[k] && !c.proj.seats[k]);
  if (enter.length || leave.length) out.push([enter.length ? `Entraria al ple ${enter.map((k) => `${short(k)} (${c.proj.seats[k]})`).join(' i ')}.` : '', leave.length ? `En sortiria ${leave.map((k) => `${short(k)} (${(c.proj.shares[k] ?? 0) > 0 ? `${pct(c.proj.shares[k] ?? 0)}, sota el 5%` : 'no es presenta'})`).join(' i ')}.` : ''].filter(Boolean).join(' '));
  const right = (['AC', 'VOX', 'PP'] as FamilyId[]).reduce((a2, k) => a2 + (c.proj.seats[k] ?? 0), 0);
  out.push(`Aliança, Vox i PP sumarien ${right} regidors (2023: ${(M23_SEATS_OFFICIAL.VOX ?? 0) + (M23_SEATS_OFFICIAL.PP ?? 0)}); Aliança sola, ${c.proj.seats.AC ?? 0}.`);
  return out;
}

export function Overview() {
  const c = useComputed();
  const status = useStore((s) => s.input.status);
  const color = useColor();
  const turnout = useStore((s) => s.params.hypotheses.turnoutRatio);
  const p = c.proj.seats[FOCUS] ?? 0, f = c.sim.forks[FOCUS]!, d = p - M23_SEATS_OFFICIAL[FOCUS];
  const STATUS = { empty: 'Sense dades', demo: 'escenari de demostració', provisional: 'dades provisionals', definitive: 'dades definitives' } as const;
  const fams = SEAT_ORDER.filter((k) => k !== 'LOC').filter((k) => (c.proj.shares[k] ?? 0) > 0.3 || M23_SEATS[k] || M23_SHARES[k] > 0.3).sort((a, b) => (c.proj.shares[b] ?? 0) - (c.proj.shares[a] ?? 0) || (M23_SHARES[b] ?? 0) - (M23_SHARES[a] ?? 0));
  const lead = p >= MAJ ? `El PSC tindria majoria absoluta (${p} de ${SEATS}).`
    : c.lead.lead > 0 ? `El PSC seria la llista més votada, sense majoria absoluta (en calen ${MAJ}).`
    : `El PSC no seria la llista més votada: el superaria ${short(c.lead.second)}.`;
  return (
    <>
      <section className="hero">
        <div>
          <p className="eb">PLE MUNICIPAL ESTIMAT · {SEATS} REGIDORS · MAJORIA {MAJ}</p>
          <p className="lead" style={{ marginTop: 10 }}>{lead}</p>
          <div className="big"><b className="num">{p}</b>
            <div className="side"><strong>regidors PSC</strong><span>forquilla {range(f.seats[0], f.seats[1])} · {pct(c.proj.shares[FOCUS] ?? 0)} del vot</span></div>
          </div>
          <div className="kpis k4">
            <div><b className={d > 0 ? 'pos' : d < 0 ? 'neg' : ''}>{d === 0 ? '=' : d > 0 ? `+${d}` : `−${-d}`}</b><span>respecte del 2023 ({M23_SEATS_OFFICIAL[FOCUS]} regidors)</span></div>
            <div><b>{Math.round(c.sim.firstShare)}%</b><span>escenaris amb el PSC primera força</span></div>
            <div><b>{Math.round(c.sim.mayorShare)}%</b><span>escenaris amb el PSC a l'alcaldia i sense majoria alternativa</span></div>
            <div><b className={c.lead.lead > 0 ? '' : 'neg'}>{c.lead.lead > 0 ? '+' : '−'}{pts(Math.abs(c.lead.lead))} p.</b><span>sobre {short(c.lead.second)} (≈{fmt((Math.abs(c.lead.lead) / 100) * c.proj.municipalValid)} vots)</span></div>
          </div>
        </div>
        <Hemicycle seats={c.proj.seats} quotients={c.proj.dh.quotients} compare={{ seats: M23_DH.seats, label: 'Ple 2023' }} />
      </section>

      <section className="block">
        <header><div><h2 className="sec">Quines majories surten?</h2><p className="q">Regidors de cada suma en l'estimació actual, amb la forquilla i el % d'escenaris simulats que arriben a {MAJ}. Una suma no pressuposa cap pacte.</p></div></header>
        <MajorityLine rows={COALITIONS.map((co) => ({
          label: co.label, sub: co.note, central: sumSeats(c.proj.seats, co.members), fork: c.sim.coalitionForks[co.id], share: c.sim.coalitions[co.id],
          strong: co.id === 'psc', color: co.withFocus ? color(FOCUS) : color('ERC'),
        }))} />
        <p className="src">Ple oficial de 2023 (27, majoria 14): PSC 9 · PSC + ERC 14 · PSC + Junts 14 · PSC + ERC + Comuns 15 · ERC + Junts + Comuns 11 · Junts + PP + Vox 12.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">PSC: 2023, referència i estimació</h2><p className="q">Regidors del PSC en el ple de 27: resultat de 2023, referència del 23J i estimació actual.</p></div></header>
        <MajorityLine min={0} max={14} rows={[
          { label: 'Municipals 2023', sub: `${M23_SEATS_OFFICIAL[FOCUS]} de 27 · Fèlix Larrosa`, central: M23_SEATS_OFFICIAL[FOCUS] },
          { label: 'Referència 23J', sub: 'generals 2023 → municipals', central: c.refProj.seats[FOCUS] ?? 0, fork: c.refSim.forks[FOCUS]!.seats },
          { label: c.live ? 'Estimació 29N' : 'Estimació actual', sub: c.live ? STATUS[status] : 'sense dades del 29N', central: p, fork: f.seats, strong: true },
        ]} />
      </section>

      <div className="row">
        <section className="block s7">
          <header><div><h2 className="sec">Distribució dels escenaris</h2><p className="q">Regidors del PSC en {fmt(c.sim.n)} escenaris simulats. És una freqüència del model, no una probabilitat electoral validada.</p></div></header>
          <Distribution hist={c.sim.focusSeatsHist} n={c.sim.n} mark={M23_SEATS_OFFICIAL[FOCUS]} />
          <p className="src">Simulació Monte Carlo amb llavor {c.sim.seed}. Paràmetres a Data &amp; Methodology.</p>
        </section>
        <section className="block s5">
          <header><h2 className="sec">Lectura</h2></header>
          <div className="summary">{summary(c, STATUS[status]).map((t, i) => <p key={i} style={{ marginBottom: 10 }} dangerouslySetInnerHTML={{ __html: t }} />)}</div>
          <p className="src">Text generat a partir de les xifres de l'escenari. Descriu canvis; no n'atribueix causes.</p>
        </section>
      </div>

      <section className="block">
        <header><div><h2 className="sec">Resultat detallat</h2><p className="q">Estimació central i forquilla per candidatura, comparades amb el 2023.</p></div></header>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Candidatura</th><th>% vàlids</th><th>2023</th><th>Vots est.</th><th>Regidors</th><th>Forquilla</th><th>Ple 2023</th></tr></thead>
            <tbody>
              {fams.map((k) => {
                const fk = c.sim.forks[k], runs = (c.proj.shares[k] ?? 0) > 0;
                return (
                  <tr key={k} className={k === FOCUS ? 'hl' : ''}>
                    <td><span className="dot" style={{ background: color(k) }} />{short(k)}</td>
                    <td>{runs ? pct(c.proj.shares[k] ?? 0) : <span className="mute">no es presenta</span>}</td>
                    <td className="mute">{M23_SHARES[k] != null ? pct(M23_SHARES[k]) : '–'}</td>
                    <td>{runs ? fmt(((c.proj.shares[k] ?? 0) / 100) * c.proj.municipalValid) : '–'}</td>
                    <td><b>{c.proj.seats[k] ?? 0}</b></td>
                    <td>{fk && runs ? range(fk.seats[0], fk.seats[1]) : '–'}</td>
                    <td className="mute">{M23_SEATS_OFFICIAL[k] ?? 0}</td>
                  </tr>
                );
              })}
              {(c.proj.shares.LOC ?? 0) > 0 && <tr><td>Llistes locals</td><td>{pct(c.proj.shares.LOC ?? 0)}</td><td className="mute">–</td><td>{fmt(((c.proj.shares.LOC ?? 0) / 100) * c.proj.municipalValid)}</td><td>0</td><td>–</td><td className="mute">0</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="src">Vots estimats amb una participació municipal del {Math.round(turnout * 100)}% dels votants de les generals. Cs no es presenta. Llistes locals: Activem Lleida, Valents o altres sense equivalent general (el model no els assigna regidors). Ple de 2023: resultats oficials definitius (27 regidors).</p>
      </section>
    </>
  );
}
