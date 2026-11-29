import { useComputed, M23_SEATS, M23_SHARES, M23_RANK } from '../../state/compute';
import { useStore } from '../../state/store';
import { Hemicycle } from '../charts/Hemicycle';
import { MajorityLine, Distribution } from '../charts/Majority';
import { fmt, pct, pts, range, short, useColor } from '../format';
import { sumSeats } from '../../engine/simulate';
import { SEAT_ORDER, FOCUS, GOV, COALITIONS, SEATS, MAJ, type FamilyId } from '../../data/families';
import type { Computed } from '../../state/compute';

const LEFT = COALITIONS.find((c) => c.id === 'left')!, ALT = COALITIONS.find((c) => c.id === 'alt')!;
const ord = (n: number) => (n === 1 ? 'primera' : n === 2 ? 'segona' : n === 3 ? 'tercera' : n === 4 ? 'quarta' : n === 5 ? 'cinquena' : `${n}a`);

export function summary(c: Computed, status: string): string[] {
  const p = c.proj.seats[FOCUS] ?? 0, f = c.sim.forks[FOCUS]!, d = p - M23_SEATS[FOCUS], v = c.proj.shares[FOCUS] ?? 0;
  const out: string[] = [];
  out.push(`${c.live ? `Amb els vots introduïts (${status.toLowerCase()})` : 'Amb la referència del 23J'}, l'estimació central dona <b>${p} regidors a ERC</b> (${pct(v)}) en un ple de ${SEATS}. El 2023 en va tenir ${M23_SEATS[FOCUS]} (${pct(M23_SHARES[FOCUS])}): ${d === 0 ? 'els mateixos' : d > 0 ? `${d} més` : `${-d} menys`}. La forquilla va de ${f.seats[0]} a ${f.seats[1]}.`);
  out.push(`La barrera del 5% és a ${pts(v - 5)} punts (≈${fmt(((v - 5) / 100) * c.proj.municipalValid)} vots). ERC queda per sota, i sense regidors, en el <b>${Math.round(c.sim.barrierShare)}% dels escenaris simulats</b>.${c.gapNext != null ? ` Per al regidor ${p + 1} li falten uns ${pts(c.gapNext)} punts.` : ''}`);
  out.push(`ERC seria la ${ord(c.rank.rank)} força${c.rank.ahead ? `, a ${pts(c.rank.gapAhead)} punts de ${short(c.rank.ahead)}` : ''}${c.rank.behind ? ` i ${pts(c.rank.gapBehind)} per davant de ${short(c.rank.behind)}` : ''}. El 2023 va ser la ${ord(M23_RANK.rank)}.`);
  const pp = c.proj.seats[GOV] ?? 0;
  out.push(`El PP d'Albiol tindria <b>${pp} regidors</b> (${pct(c.proj.shares[GOV] ?? 0)}; 2023: 18): ${pp >= MAJ ? `majoria absoluta, ${pp - MAJ + 1 > 1 ? `${pp - MAJ} per sobre del llindar` : 'just al llindar'}` : `${MAJ - pp} per sota de la majoria`}. Té majoria absoluta en el <b>${Math.round(c.sim.govMajShare)}% dels escenaris</b>.`);
  const l = sumSeats(c.proj.seats, LEFT.members), a = sumSeats(c.proj.seats, ALT.members);
  out.push(`PSC, ERC, Comuns i Guanyem sumarien ${l} regidors; amb Junts, ${a}. Una majoria alternativa amb ERC (≥ ${MAJ}) surt en el <b>${Math.round(c.sim.altShare)}%</b> dels escenaris. Sense majoria alternativa, l'alcaldia és per a la llista més votada (LOREG, art. 196).`);
  const enter = (Object.keys(c.proj.seats) as FamilyId[]).filter((k) => c.proj.seats[k] && !M23_SEATS[k]);
  const leave = (Object.keys(M23_SEATS) as FamilyId[]).filter((k) => M23_SEATS[k] && !c.proj.seats[k]);
  if (enter.length || leave.length) out.push([enter.length ? `Entraria al ple ${enter.map((k) => `${short(k)} (${c.proj.seats[k]})`).join(' i ')}.` : '', leave.length ? `En sortiria ${leave.map((k) => `${short(k)} (${(c.proj.shares[k] ?? 0) > 0 ? `${pct(c.proj.shares[k] ?? 0)}, sota el 5%` : 'no es presenta'})`).join(' i ')}.` : ''].filter(Boolean).join(' '));
  return out;
}

export function Overview() {
  const c = useComputed();
  const status = useStore((s) => s.input.status);
  const color = useColor();
  const turnout = useStore((s) => s.params.hypotheses.turnoutRatio);
  const p = c.proj.seats[FOCUS] ?? 0, f = c.sim.forks[FOCUS]!, d = p - M23_SEATS[FOCUS], v = c.proj.shares[FOCUS] ?? 0;
  const STATUS = { empty: 'Sense dades', demo: 'escenari de demostració', provisional: 'dades provisionals', definitive: 'dades definitives' } as const;
  const fams = SEAT_ORDER.filter((k) => k !== 'LOC').filter((k) => (c.proj.shares[k] ?? 0) > 0.3 || M23_SEATS[k] || M23_SHARES[k] > 0.3).sort((a, b) => (c.proj.shares[b] ?? 0) - (c.proj.shares[a] ?? 0) || (M23_SHARES[b] ?? 0) - (M23_SHARES[a] ?? 0));
  const pp = c.proj.seats[GOV] ?? 0;
  const lead = pp >= MAJ
    ? `Albiol manté la majoria absoluta (${pp} de ${SEATS}). ERC ${p ? `conserva ${p === 1 ? '1 regidor' : `${p} regidors`}` : 'queda fora del ple'} amb el ${pct(v)} del vot.`
    : `El PP es queda sense majoria absoluta (${pp} de ${SEATS}). ERC ${p ? `obté ${p === 1 ? '1 regidor' : `${p} regidors`}` : 'queda fora del ple'} amb el ${pct(v)} del vot.`;
  return (
    <>
      <section className="hero">
        <div>
          <p className="eb">PLE MUNICIPAL ESTIMAT · {SEATS} REGIDORS · MAJORIA {MAJ}</p>
          <p className="lead" style={{ marginTop: 10 }}>{lead}</p>
          <div className="big"><b className="num">{p}</b>
            <div className="side"><strong>regidors ERC</strong><span>forquilla {range(f.seats[0], f.seats[1])} · {pct(v)} del vot</span></div>
          </div>
          <div className="kpis k4">
            <div><b className={d > 0 ? 'pos' : d < 0 ? 'neg' : ''}>{d === 0 ? '=' : d > 0 ? `+${d}` : `−${-d}`}</b><span>respecte del 2023 ({M23_SEATS[FOCUS]} regidors)</span></div>
            <div><b className={c.sim.barrierShare >= 10 ? 'neg' : ''}>{Math.round(c.sim.barrierShare)}%</b><span>escenaris amb ERC sota el 5% (sense regidors)</span></div>
            <div><b>{Math.round(c.sim.govMajShare)}%</b><span>escenaris amb majoria absoluta d'Albiol</span></div>
            <div><b>{Math.round(c.sim.altShare)}%</b><span>escenaris amb majoria alternativa amb ERC</span></div>
          </div>
        </div>
        <Hemicycle seats={c.proj.seats} quotients={c.proj.dh.quotients} compare={{ seats: M23_SEATS, label: 'Ple 2023' }} />
      </section>

      <section className="block">
        <header><div><h2 className="sec">Quines majories surten?</h2><p className="q">Regidors de cada suma en l'estimació actual, amb la forquilla i el % d'escenaris simulats que arriben a {MAJ}. Una suma no pressuposa cap pacte.</p></div></header>
        <MajorityLine min={0} max={22} rows={COALITIONS.map((co) => ({
          label: co.label, sub: co.note, central: sumSeats(c.proj.seats, co.members), fork: c.sim.coalitionForks[co.id], share: c.sim.coalitions[co.id],
          strong: co.id === 'pp' || co.id === 'left', color: co.withFocus ? color(FOCUS) : color(GOV),
        }))} />
        <p className="src">Ple de 2023 (27, majoria 14): PP 18 · PSC + ERC + Comuns + Guanyem 9 · ERC + PSC 6 · ERC + Comuns + Guanyem 5. Junts (4,8%) i Vox (1,3%) van quedar sota el 5%.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">ERC: 2023, referència i estimació</h2><p className="q">Regidors d'ERC: ple de 2023, referència del 23J i estimació actual. Amb un ple de {SEATS}, el 5% dels vàlids equival a uns 1,4 regidors: per sota, cap.</p></div></header>
        <MajorityLine min={0} max={8} maj={false} rows={[
          { label: 'Municipals 2023', sub: `${pct(M23_SHARES[FOCUS])} · ple de ${SEATS}`, central: M23_SEATS[FOCUS] },
          { label: 'Referència 23J', sub: 'generals 2023 → municipals', central: c.refProj.seats[FOCUS] ?? 0, fork: c.refSim.forks[FOCUS]!.seats },
          { label: c.live ? 'Estimació 29N' : 'Estimació actual', sub: c.live ? STATUS[status] : 'sense dades del 29N', central: p, fork: f.seats, strong: true },
        ]} />
      </section>

      <div className="row">
        <section className="block s7">
          <header><div><h2 className="sec">Distribució dels escenaris</h2><p className="q">Regidors d'ERC en {fmt(c.sim.n)} escenaris simulats. La barra del 0 són els escenaris per sota del 5%. És una freqüència del model, no una probabilitat electoral validada.</p></div></header>
          <Distribution hist={c.sim.focusSeatsHist} n={c.sim.n} mark={M23_SEATS[FOCUS]} />
          <p className="src">Simulació Monte Carlo amb llavor {c.sim.seed}. Paràmetres a Data &amp; Methodology.</p>
        </section>
        <section className="block s5">
          <header><h2 className="sec">Lectura</h2></header>
          <div className="summary">{summary(c, STATUS[status]).map((t, i) => <p key={i} style={{ marginBottom: 10 }} dangerouslySetInnerHTML={{ __html: t }} />)}</div>
          <p className="src">Text generat a partir de les xifres de l'escenari. Descriu canvis; no n'atribueix causes.</p>
        </section>
      </div>

      <section className="block">
        <header><div><h2 className="sec">Resultat detallat</h2><p className="q">Estimació central i forquilla per candidatura, comparades amb les municipals de 2023.</p></div></header>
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
                    <td className="mute">{M23_SEATS[k] ?? 0}</td>
                  </tr>
                );
              })}
              {(c.proj.shares.LOC ?? 0) > 0 && <tr><td>Llistes locals</td><td>{pct(c.proj.shares.LOC ?? 0)}</td><td className="mute">{pct(M23_SHARES.LOC ?? 0)}</td><td>{fmt(((c.proj.shares.LOC ?? 0) / 100) * c.proj.municipalValid)}</td><td>0</td><td>–</td><td className="mute">0</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="src">Vots estimats amb una participació municipal del {Math.round(turnout * 100)}% dels votants de les generals. Cs i la CUP no es presenten. Ple de 2023: resultats oficials definitius (27 regidors).</p>
      </section>
    </>
  );
}
