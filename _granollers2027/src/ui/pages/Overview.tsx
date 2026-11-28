import { useComputed, M23_SEATS, M23_SHARES } from '../../state/compute';
import { useStore } from '../../state/store';
import { Hemicycle } from '../charts/Hemicycle';
import { MajorityLine, Distribution } from '../charts/Majority';
import { fmt, pct, pts, range, short, useColor } from '../format';
import { dhondt } from '../../engine/dhondt';
import { byId, familyVotes } from '../../data/elections';
import { SEAT_ORDER, type FamilyId } from '../../data/families';
import type { Computed } from '../../state/compute';

// Quocients reals del ple de 2023 (per a la comparació a l'hemicicle)
const M23 = byId('M2023');
const M23_DH = dhondt(Object.entries(familyVotes(M23)).filter(([f]) => f !== 'LOC').map(([id, votes]) => ({ id, votes: votes! })), (M23.blank ?? 0) + (familyVotes(M23).LOC ?? 0));

export function summary(c: Computed, status: string): string[] {
  const p = c.proj.seats.PSC ?? 0, f = c.sim.forks.PSC!, d = p - M23_SEATS.PSC;
  const out: string[] = [];
  out.push(`${c.live ? `Amb els vots introduïts (${status.toLowerCase()})` : 'Amb la referència del 23J'}, l'estimació central dona <b>${p} regidors al PSC</b> (${pct(c.proj.shares.PSC ?? 0)}), ${d === 0 ? 'els mateixos que el 2023' : d > 0 ? `${d} més que el 2023` : `${-d} menys que el 2023`}. La forquilla va de ${f.seats[0]} a ${f.seats[1]}.`);
  out.push(`El <b>${Math.round(c.sim.majorityShare)}% dels escenaris simulats</b> arriba als 13 regidors.`);
  if (c.gap != null && c.m23Gap != null) {
    const dd = c.m23Gap - c.gap;
    out.push(c.gap > 0
      ? `Al PSC li falten <b>${pts(c.gap)} punts</b> de vot per al regidor 13: ${Math.abs(dd) < 0.05 ? 'la mateixa distància que' : `${pts(Math.abs(dd))} punts ${dd > 0 ? 'menys' : 'més'} que`} a les municipals de 2023.`
      : `El PSC supera el llindar de la majoria amb <b>${pts(-c.gap)} punts</b> de marge.`);
  }
  const others = (Object.keys(c.proj.seats) as FamilyId[]).filter((k) => k !== 'PSC' && c.proj.seats[k]).sort((a, b) => c.proj.seats[b] - c.proj.seats[a] || (c.proj.shares[b] ?? 0) - (c.proj.shares[a] ?? 0));
  if (others[0]) out.push(`La segona força seria ${short(others[0])} amb ${c.proj.seats[others[0]]} regidors (2023: ${M23_SEATS[others[0]] ?? 0}).`);
  const enter = (Object.keys(c.proj.seats) as FamilyId[]).filter((k) => c.proj.seats[k] && !M23_SEATS[k]);
  const leave = (Object.keys(M23_SEATS) as FamilyId[]).filter((k) => M23_SEATS[k] && !c.proj.seats[k]);
  if (enter.length || leave.length) out.push([enter.length ? `Entraria al ple ${enter.map((k) => `${short(k)} (${c.proj.seats[k]})`).join(' i ')}.` : '', leave.length ? `En sortiria ${leave.map((k) => `${short(k)} (${pct(c.proj.shares[k] ?? 0)}, sota el 5%)`).join(' i ')}.` : ''].filter(Boolean).join(' '));
  const right = (c.proj.seats.PP ?? 0) + (c.proj.seats.VOX ?? 0);
  out.push(`PP i Vox sumarien ${right} regidors (2023: ${(M23_SEATS.PP ?? 0) + (M23_SEATS.VOX ?? 0)}).`);
  return out;
}

export function Overview() {
  const c = useComputed();
  const status = useStore((s) => s.input.status);
  const color = useColor();
  const turnout = useStore((s) => s.params.hypotheses.turnoutRatio);
  const p = c.proj.seats.PSC ?? 0, f = c.sim.forks.PSC!, d = p - M23_SEATS.PSC;
  const STATUS = { empty: 'Sense dades', demo: 'escenari de demostració', provisional: 'dades provisionals', definitive: 'dades definitives' } as const;
  const fams = SEAT_ORDER.filter((k) => k !== 'LOC').filter((k) => (c.proj.shares[k] ?? 0) > 0.3 || M23_SEATS[k]).sort((a, b) => (c.proj.shares[b] ?? 0) - (c.proj.shares[a] ?? 0));
  const lead = p >= 13 ? 'El PSC arriba a la majoria absoluta en l’estimació central.'
    : p === 12 ? 'El PSC es queda a un regidor de la majoria absoluta.'
    : `El PSC es queda a ${13 - p} regidors de la majoria absoluta.`;
  return (
    <>
      <section className="hero">
        <div>
          <p className="eb">PLE MUNICIPAL ESTIMAT · 25 REGIDORS · MAJORIA 13</p>
          <p className="lead" style={{ marginTop: 10 }}>{lead}</p>
          <div className="big"><b className="num">{p}</b>
            <div className="side"><strong>regidors PSC</strong><span>forquilla {range(f.seats[0], f.seats[1])} · {pct(c.proj.shares.PSC ?? 0)} del vot</span></div>
          </div>
          <div className="kpis">
            <div><b className={d > 0 ? 'pos' : d < 0 ? 'neg' : ''}>{d === 0 ? '=' : d > 0 ? `+${d}` : `−${-d}`}</b><span>respecte del ple de 2023 ({M23_SEATS.PSC})</span></div>
            <div><b>{Math.round(c.sim.majorityShare)}%</b><span>escenaris simulats amb majoria</span></div>
            <div><b>{c.gap == null ? '–' : `${pts(Math.abs(c.gap))} p.`}</b><span>{c.gap == null ? 'sense càlcul' : c.gap > 0 ? `falten per al 13è (≈${fmt((c.gap / 100) * c.proj.municipalValid)} vots)` : `de marge sobre el 13è (≈${fmt((-c.gap / 100) * c.proj.municipalValid)} vots)`}</span></div>
          </div>
        </div>
        <Hemicycle seats={c.proj.seats} quotients={c.proj.dh.quotients} compare={{ seats: M23_DH.seats, label: 'Ple 2023' }} />
      </section>

      <section className="block">
        <header><div><h2 className="sec">A quina distància som dels 13?</h2><p className="q">Escons del PSC: resultat real de 2023, referència del 23J i estimació actual, sobre una escala comuna.</p></div></header>
        <MajorityLine rows={[
          { label: 'Municipals 2023', sub: 'resultat oficial', central: M23_SEATS.PSC },
          { label: 'Referència 23J', sub: 'generals 2023 → municipals', central: c.refProj.seats.PSC ?? 0, fork: c.refSim.forks.PSC!.seats },
          { label: c.live ? 'Estimació 29N' : 'Estimació actual', sub: c.live ? STATUS[status] : 'sense dades del 29N', central: p, fork: f.seats, strong: true },
        ]} />
      </section>

      <div className="row">
        <section className="block s7">
          <header><div><h2 className="sec">Distribució dels escenaris</h2><p className="q">Regidors del PSC en {fmt(c.sim.n)} escenaris simulats. És una freqüència del model, no una probabilitat electoral validada.</p></div></header>
          <Distribution hist={c.sim.pscSeatsHist} n={c.sim.n} />
          <p className="src">Simulació Monte Carlo amb llavor {c.sim.seed}. Paràmetres a Data &amp; Methodology.</p>
        </section>
        <section className="block s5">
          <header><h2 className="sec">Lectura</h2></header>
          <div className="summary">{summary(c, STATUS[status]).map((t, i) => <p key={i} style={{ marginBottom: 10 }} dangerouslySetInnerHTML={{ __html: t }} />)}</div>
          <p className="src">Text generat a partir de les xifres de l'escenari. Descriu canvis; no n'atribueix causes.</p>
        </section>
      </div>

      <section className="block">
        <header><div><h2 className="sec">Resultat detallat</h2><p className="q">Estimació central i forquilla per candidatura, comparades amb el ple de 2023.</p></div></header>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Candidatura</th><th>% vàlids</th><th>2023</th><th>Vots est.</th><th>Regidors</th><th>Forquilla</th><th>Ple 2023</th></tr></thead>
            <tbody>
              {fams.map((k) => {
                const fk = c.sim.forks[k];
                return (
                  <tr key={k} className={k === 'PSC' ? 'hl' : ''}>
                    <td><span className="dot" style={{ background: color(k) }} />{short(k)}</td>
                    <td>{pct(c.proj.shares[k] ?? 0)}</td>
                    <td className="mute">{M23_SHARES[k] != null ? pct(M23_SHARES[k]) : '–'}</td>
                    <td>{c.proj.shares[k] ? fmt(((c.proj.shares[k] ?? 0) / 100) * c.proj.municipalValid) : '–'}</td>
                    <td><b>{c.proj.seats[k] ?? 0}</b></td>
                    <td>{fk ? range(fk.seats[0], fk.seats[1]) : '–'}</td>
                    <td className="mute">{M23_SEATS[k] ?? 0}</td>
                  </tr>
                );
              })}
              <tr><td>Llistes locals</td><td>{pct(c.proj.shares.LOC ?? 0)}</td><td className="mute">{pct(M23_SHARES.LOC ?? 0)}</td><td>{fmt(((c.proj.shares.LOC ?? 0) / 100) * c.proj.municipalValid)}</td><td>0</td><td>–</td><td className="mute">0</td></tr>
            </tbody>
          </table>
        </div>
        <p className="src">Vots estimats amb una participació municipal del {Math.round(turnout * 100)}% dels votants de les generals. Ple de 2023: resultats oficials definitius.</p>
      </section>
    </>
  );
}
