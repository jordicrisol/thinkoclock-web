import { useState } from 'react';
import { ALL_ELECTIONS, byId, familyShares, familyVotes, familySeats, validVotes, PAIRS, type Election } from '../../data/elections';
import { FAMILIES, EQUIVALENCES, FOCUS, type FamilyId } from '../../data/families';
import { useComputed } from '../../state/compute';
import { useColor, useWidth, pct, fmt, signed, short } from '../format';

const T0 = Date.parse('2015-01-01'), T1 = Date.parse('2027-09-01');
const tx = (d: string) => (Date.parse(d) - T0) / (T1 - T0);
const TYPE = { municipal: 'Municipals', general: 'Generals', parlament: 'Parlament' } as const;

/** Gràfic principal: ERC a generals i municipals, observat vs estimat. */
function GenMun() {
  const c = useComputed();
  const color = useColor();
  const [ref, w] = useWidth<HTMLDivElement>();
  const W = Math.max(320, w), H = W < 560 ? 300 : 340, L = 40, R = W < 560 ? 70 : 120, T = 20, B = 34;
  const X = (d: string) => L + tx(d) * (W - L - R), Y = (v: number) => T + ((28 - v) / 28) * (H - T - B);
  const G = PAIRS.map(([g]) => ({ d: byId(g).date, v: familyShares(byId(g))[FOCUS]! }));
  const MA = PAIRS.map(([, m]) => ({ d: byId(m).date, v: familyShares(byId(m))[FOCUS] }));
  const M = MA.filter((p) => p.v != null) as { d: string; v: number }[], Ml = M[M.length - 1];
  const coal = { d: byId('M2019').date, v: familyShares(byId('M2019')).GER ?? 0 }; // 2019: ERC dins la coalició amb Guanyem
  const g29 = c.live ? (c.proj.generalShares[FOCUS] ?? 0) : null;
  const est = c.proj.shares[FOCUS] ?? 0, fk = c.sim.forks[FOCUS]!.share;
  const path = (a: { d: string; v: number }[]) => a.map((p, i) => `${i ? 'L' : 'M'}${X(p.d).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' ');
  const red = color(FOCUS);
  const D29 = '2026-11-29', D27 = '2027-05-23';
  return (
    <div className="fig" ref={ref} style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label="Vot d'ERC a Badalona: generals i municipals des del 2015, i estimació 2027">
        {[5, 10, 15, 20, 25].map((v) => <g key={v}><line x1={L} x2={W - 8} y1={Y(v)} y2={Y(v)} stroke={v === 5 ? 'var(--gold)' : 'var(--line2)'} strokeDasharray={v === 5 ? '4 4' : undefined} /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize={12} className="num" style={v === 5 ? { fill: 'var(--gold)', fontWeight: 600 } : undefined}>{v}%</text></g>)}
        <text x={L + 6} y={Y(5) - 5} fontSize={11} style={{ fill: 'var(--gold)' }}>barrera del 5%</text>
        {['2015', '2019', '2023', '2027'].map((y) => <text key={y} x={X(`${y}-06-01`)} y={H - 10} textAnchor="middle" fontSize={12}>{y}</text>)}
        <rect x={X('2026-10-15')} y={T - 6} width={W - 8 - X('2026-10-15')} height={H - T - B + 6} fill="var(--chip)" opacity={0.6} />
        <text x={X('2026-10-15') + 6} y={T + 6} fontSize={11} style={{ fill: 'var(--mute)' }}>estimació</text>
        <path d={`M${X(Ml.d)} ${Y(Ml.v)} L${X(D27)} ${Y(fk[1])} L${X(D27)} ${Y(fk[0])} Z`} fill={red} opacity={0.12} />
        <path d={path(G)} fill="none" stroke="var(--ink2)" strokeWidth={2} />
        <path d={path(M)} fill="none" stroke={red} strokeWidth={3} strokeDasharray="8 4" />
        <rect x={X(coal.d) - 5} y={Y(coal.v) - 5} width={10} height={10} fill="var(--surface)" stroke={red} strokeWidth={2} /><text x={X(coal.d) + 10} y={Y(coal.v) + 4} fontSize={11} style={{ fill: red }}>2019: amb Guanyem {pct(coal.v, 0)}</text>
        {g29 != null && <path d={`M${X(G[2].d)} ${Y(G[2].v)} L${X(D29)} ${Y(g29)}`} stroke="var(--ink2)" strokeWidth={2} strokeDasharray="2 5" fill="none" />}
        <path d={`M${X(Ml.d)} ${Y(Ml.v)} L${X(D27)} ${Y(est)}`} stroke={red} strokeWidth={3} strokeDasharray="2 6" fill="none" strokeLinecap="round" />
        {G.map((p, i) => <g key={p.d}><circle cx={X(p.d)} cy={Y(p.v)} r={5} fill="var(--surface)" stroke="var(--ink2)" strokeWidth={2} /><text x={X(p.d)} y={(MA[i].v ?? 0) > p.v ? Y(p.v) + 20 : Y(p.v) - 10} textAnchor="middle" fontSize={12} className="num">{pct(p.v, 0)}</text></g>)}
        {M.map((p) => { const g = G.find((x) => x.d.slice(0, 4) === p.d.slice(0, 4))!; return <g key={p.d}><circle cx={X(p.d)} cy={Y(p.v)} r={6} fill={red} /><text x={X(p.d)} y={p.v > g.v ? Y(p.v) - 12 : Y(p.v) + 20} textAnchor="middle" fontSize={12} className="num" style={{ fill: red, fontWeight: 600 }}>{pct(p.v, 0)}</text></g>; })}
        {g29 != null && <g><circle cx={X(D29)} cy={Y(g29)} r={5} fill="var(--surface)" stroke="var(--ink2)" strokeWidth={2} strokeDasharray="2 2" /><text x={X(D29) - 8} y={Y(g29) - 10} textAnchor="end" fontSize={12} className="num">29N {pct(g29, 0)}</text></g>}
        <g><circle cx={X(D27)} cy={Y(est)} r={7} fill="var(--surface)" stroke={red} strokeWidth={3} /><text x={X(D27) + 12} y={Y(est) + 4} fontSize={12} className="num" style={{ fill: red, fontWeight: 700 }}>{pct(est, 0)}</text>
          <text x={X(D27) + 12} y={Y(est) + 19} fontSize={11} style={{ fill: 'var(--mute)' }}>{pct(fk[0], 0)}–{pct(fk[1], 0)}</text></g>
      </svg>
    </div>
  );
}

type Metric = 'pct' | 'votes' | 'seats';
function SmallMultiple({ f, metric }: { f: FamilyId; metric: Metric }) {
  const color = useColor();
  const [ref, w] = useWidth<HTMLDivElement>();
  const W = Math.max(220, w), H = 150, L = 34, R = 10, T = 14, B = 22;
  const val = (e: Election) => metric === 'pct' ? familyShares(e)[f] : metric === 'votes' ? familyVotes(e)[f] : e.type === 'municipal' ? (familySeats(e)[f] ?? 0) : undefined;
  const series = (['general', 'municipal', 'parlament'] as const).map((t) => ({ t, pts: ALL_ELECTIONS.filter((e) => e.type === t).map((e) => ({ e, v: val(e) })).filter((p) => p.v != null) as { e: Election; v: number }[] }));
  const mx = Math.max(1, ...series.flatMap((s) => s.pts.map((p) => p.v))) * 1.15;
  const X = (d: string) => L + ((Date.parse(d) - T0) / (Date.parse('2024-12-31') - T0)) * (W - L - R), Y = (v: number) => T + (1 - v / mx) * (H - T - B);
  const c = color(f);
  const fmtV = (v: number) => (metric === 'pct' ? pct(v, 0) : metric === 'votes' ? fmt(v) : String(v));
  return (
    <div>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="dot" style={{ background: c, marginRight: 0 }} />{FAMILIES[f].short}</h3>
      <div className="fig" ref={ref} style={{ height: H }}>
        <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label={`Evolució de ${FAMILIES[f].name}`}>
          <line x1={L} x2={W - R} y1={Y(0)} y2={Y(0)} stroke="var(--line)" />
          <text x={L - 6} y={Y(mx / 1.15) + 4} textAnchor="end" fontSize={10} className="num">{fmtV(mx / 1.15)}</text>
          {['2015', '2019', '2023'].map((y) => <text key={y} x={X(`${y}-06-01`)} y={H - 6} textAnchor="middle" fontSize={10}>{y}</text>)}
          {series.map(({ t, pts }) => pts.length > 0 && (
            <g key={t}>
              {t !== 'parlament' && <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.e.date)} ${Y(p.v)}`).join(' ')} fill="none" stroke={t === 'municipal' ? c : 'var(--mute)'} strokeWidth={t === 'municipal' ? 2.5 : 1.5} strokeDasharray={t === 'general' ? '3 3' : undefined} />}
              {pts.map((p) => t === 'parlament'
                ? <rect key={p.e.id} x={X(p.e.date) - 4} y={Y(p.v) - 4} width={8} height={8} transform={`rotate(45 ${X(p.e.date)} ${Y(p.v)})`} fill="var(--surface)" stroke="var(--ink2)" strokeWidth={1.5}><title>{`${p.e.label}: ${fmtV(p.v)}`}</title></rect>
                : <circle key={p.e.id} cx={X(p.e.date)} cy={Y(p.v)} r={t === 'municipal' ? 4 : 3} fill={t === 'municipal' ? c : 'var(--surface)'} stroke={t === 'municipal' ? c : 'var(--mute)'} strokeWidth={1.5}><title>{`${p.e.label}: ${fmtV(p.v)}${p.e.status !== 'official' ? ' (dada parcial)' : ''}`}</title></circle>)}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export function Trends() {
  const [metric, setMetric] = useState<Metric>('pct');
  const [sel, setSel] = useState('M2023');
  const [a, setA] = useState('M2019'), [b, setB] = useState('M2023');
  const color = useColor();
  const E = byId(sel), V = validVotes(E);
  const A = byId(a), B = byId(b), sa = familyShares(A), sb = familyShares(B), va = familyVotes(A), vb = familyVotes(B);
  const fams = (Object.keys(FAMILIES) as FamilyId[]).filter((f) => (sa[f] ?? 0) > 0.3 || (sb[f] ?? 0) > 0.3);
  const comparable = (f: FamilyId) => !((sa[f] == null && A.status !== 'official') || (sb[f] == null && B.status !== 'official'));
  const maxd = Math.max(1, ...fams.filter(comparable).map((f) => Math.abs((sb[f] ?? 0) - (sa[f] ?? 0))));
  const turnout = ALL_ELECTIONS.filter((e) => e.census && e.voters);
  return (
    <>
      <p className="eb">02 · ELECTORAL TRENDS</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><div><h2 className="sec">A Badalona, ERC fa menys vot a les municipals que a les generals</h2>
          <p className="q">El 2015, ERC va fer un 11,0% a les municipals i un 9,8% a les generals. El 2023, un 7,6% a les municipals i un 9,7% a les generals del 23J (2.667 vots més dos mesos després): el vot d'Albiol (PP 55,7% municipal, 16,6% general) també arrossega votants d'altres espais. El 2019 ERC va anar amb Guanyem (24,5%). Línia de punts gruixuda: resultat introduït del 29N i estimació 2027 amb la forquilla. Línia daurada: barrera del 5%.</p></div>
          <div className="legend"><span><i style={{ background: 'var(--ink2)' }} />Generals</span><span><i style={{ background: color(FOCUS) }} />Municipals</span></div></header>
        <GenMun />
        <p className="src">Font: Dades Obertes de Catalunya (Generalitat), sense vot exterior. Generals 2015 = 20D; 2019 = 28A (la més propera a les municipals de maig). Municipals 2019: coalició no desglossable (quadre buit). Estimació: model exploratori v1.1.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Cronologia electoral</h2><p className="q">Selecciona una convocatòria per consultar-ne les dades disponibles.</p></div></header>
        <div className="scroll"><div style={{ display: 'flex', gap: 0, minWidth: 720, borderBottom: '1px solid var(--line)' }}>
          {ALL_ELECTIONS.map((e) => (
            <button key={e.id} onClick={() => setSel(e.id)} aria-pressed={sel === e.id} style={{ flex: 1, textAlign: 'left', border: 0, borderTop: `3px solid ${sel === e.id ? 'var(--ink)' : 'transparent'}`, background: 'transparent', padding: '10px 8px 12px', cursor: 'pointer' }}>
              <span className="xs mute">{e.date.slice(0, 4)} · {TYPE[e.type]}</span><br /><b style={{ fontSize: 14 }}>{e.label.replace(/ \d{4}$/, '')}</b>
              {e.status !== 'official' && <span className="xs" style={{ color: 'var(--warn)', display: 'block' }}>dades parcials</span>}
            </button>
          ))}
        </div></div>
        <div className="row" style={{ marginTop: 14 }}>
          <div className="s7 scroll">
            <table className="tbl"><thead><tr><th>Candidatura</th><th>Espai</th><th>Vots</th><th>% vàlids</th>{E.type === 'municipal' && <th>Regidors</th>}</tr></thead>
              <tbody>{E.rows.map((r) => <tr key={r.label}><td><span className="dot" style={{ background: color(r.family) }} />{r.label}{r.approx ? ' *' : ''}</td><td className="mute">{short(r.family)}</td><td>{fmt(r.votes)}</td><td>{pct((100 * r.votes) / V)}</td>{E.type === 'municipal' && <td><b>{r.seats ?? '–'}</b></td>}</tr>)}
                {E.blank != null && <tr><td className="mute">Vots en blanc</td><td /><td>{fmt(E.blank)}</td><td>{pct((100 * E.blank) / V)}</td>{E.type === 'municipal' && <td />}</tr>}
              </tbody></table>
          </div>
          <div className="s5 small">
            <p><b>{E.label}</b> · {new Date(E.date).toLocaleDateString('ca-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p style={{ marginTop: 6 }}>Cens: <b className="num">{E.census ? fmt(E.census) : 'no disponible'}</b> · Participació: <b className="num">{E.census && E.voters ? pct((100 * E.voters) / E.census) : 'no disponible'}</b></p>
            <p style={{ marginTop: 6 }}>Estat: <b>{E.status === 'official' ? 'oficial i complet' : 'oficial però parcial'}</b></p>
            {E.notes && <p className="mute" style={{ marginTop: 6 }}>{E.notes}</p>}
            <p className="src">Font: {E.source}{E.rows.some((r) => r.approx) ? ' · * valor aproximat' : ''}</p>
          </div>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Evolució per espai polític</h2><p className="q">Cercle ple i línia contínua: municipals. Cercle buit i línia discontínua: generals. Rombes: Parlament 2021 i 2024. Les coalicions s'agrupen per espais; vegeu les equivalències a sota.</p></div>
          <div className="toggle" role="group" aria-label="Mètrica">
            {([['pct', '% de vot'], ['votes', 'Vots'], ['seats', 'Regidors']] as [Metric, string][]).map(([k, l]) => <button key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>)}
          </div></header>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: '18px 28px' }}>
          {(['ERC', 'PP', 'PSC', 'COM', 'GBE', 'GER', 'JUN', 'VOX', 'AC', 'CUP', 'CS'] as FamilyId[]).map((f) => <SmallMultiple key={f} f={f} metric={metric} />)}
          <div>
            <h3>Participació</h3>
            <table className="tbl" style={{ marginTop: 8 }}><tbody>{turnout.map((e) => <tr key={e.id}><td className="small">{e.label}</td><td className="num">{pct((100 * e.voters!) / e.census!)}</td></tr>)}</tbody></table>
          </div>
        </div>
        <details style={{ marginTop: 16 }} className="small"><summary style={{ cursor: 'pointer' }}>Equivalències entre candidatures</summary>
          <ul style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].name}:</b> {q.note}</li>)}</ul></details>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Comparador d'eleccions</h2><p className="q">Diferència entre dues convocatòries per espai polític. Són canvis agregats: no indiquen transferències de vot entre partits.</p></div>
          <div className="btns">
            <select className="in" style={{ width: 'auto' }} value={a} onChange={(e) => setA(e.target.value)} aria-label="Elecció A">{ALL_ELECTIONS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select>
            <span style={{ alignSelf: 'center' }}>→</span>
            <select className="in" style={{ width: 'auto' }} value={b} onChange={(e) => setB(e.target.value)} aria-label="Elecció B">{ALL_ELECTIONS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select>
          </div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 560 }}>
          <thead><tr><th>Espai</th><th>{A.label}</th><th>{B.label}</th><th style={{ width: '34%', textAlign: 'center' }}>Diferència (punts)</th><th>Vots</th></tr></thead>
          <tbody>{fams.map((f) => {
            const na = sa[f] == null && A.status !== 'official', nb = sb[f] == null && B.status !== 'official', nd = na || nb;
            const d = (sb[f] ?? 0) - (sa[f] ?? 0), dv = (vb[f] ?? 0) - (va[f] ?? 0), wpct = nd ? 0 : (Math.abs(d) / maxd) * 50;
            return <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{short(f)}</td><td className={na ? 'mute' : ''}>{na ? 'n/d' : pct(sa[f] ?? 0)}</td><td className={nb ? 'mute' : ''}>{nb ? 'n/d' : pct(sb[f] ?? 0)}</td>
              <td>{nd ? <span className="xs mute">sense dada comparable</span> : <><div style={{ position: 'relative', height: 16 }}><i style={{ position: 'absolute', left: '50%', top: -4, bottom: -4, borderLeft: '1px solid var(--ink)' }} /><i style={{ position: 'absolute', top: 3, height: 10, background: color(f), left: d >= 0 ? '50%' : `${50 - wpct}%`, width: `${wpct}%` }} /></div><span className={`xs num ${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}`}>{signed(d)}</span></>}</td>
              <td className="num">{nd ? '–' : `${dv > 0 ? '+' : dv < 0 ? '−' : ''}${fmt(Math.abs(dv))}`}</td></tr>;
          })}</tbody></table></div>
        {(A.status !== 'official' || B.status !== 'official') && <p className="src">Atenció: una de les dues convocatòries té dades parcials. Les diferències dels espais no desglossats no són fiables.</p>}
        {A.type !== B.type && <p className="src">Compareu tipus d'elecció diferents ({TYPE[A.type]} i {TYPE[B.type]}): la participació i l'oferta electoral no són equivalents.</p>}
      </section>
    </>
  );
}
