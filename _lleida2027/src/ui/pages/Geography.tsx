import { Fragment, useMemo, useState } from 'react';
import { SECTIONS, type SectionResult } from '../../data/elections';
import { FAMILIES, FOCUS, type FamilyId } from '../../data/families';
import { useColor, fmt, pct, signed } from '../format';
import { SectionMap, type MapValue } from '../charts/SectionMap';

// Dades internes opcionals (prioritat de l'equip): només existeixen en local, fora del repositori.
const PRIV = import.meta.glob('../../../private/sections-priority.json', { eager: true, import: 'default' }) as Record<string, Record<string, { priority: number }>>;
const PRIORITY = Object.values(PRIV)[0] ?? null;

type ElId = 'M2019' | 'M2023' | 'G2023' | 'P2024';
const EL: { id: ElId; label: string }[] = [{ id: 'M2019', label: 'Municipals 19' }, { id: 'M2023', label: 'Municipals 23' }, { id: 'G2023', label: 'Generals 23J' }, { id: 'P2024', label: 'Parlament 24' }];
const COLS: FamilyId[] = ['PSC', 'ERC', 'JUN', 'PP', 'VOX', 'AC', 'COM', 'CUP', 'CS', 'LOC'];
const valid = (s: SectionResult) => s.voters - s.null;
const share = (s: SectionResult, f: FamilyId) => (100 * (s.votes[f] ?? 0)) / valid(s);
const turnout = (s: SectionResult) => (100 * s.voters) / s.census;
const keys = Object.keys(SECTIONS.M2023).sort();
type Sort = { k: string; d: 1 | -1 };

function SortTh({ k, l, sort, set }: { k: string; l: string; sort: Sort; set: (s: Sort) => void }) {
  return <th><button onClick={() => set({ k, d: sort.k === k ? (-sort.d as 1 | -1) : -1 })} style={{ border: 0, background: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: 0 }}>{l}{sort.k === k ? (sort.d === -1 ? ' ↓' : ' ↑') : ''}</button></th>;
}
function sortRows<T>(rows: T[], get: (r: T, k: string) => number | string, sort: Sort) {
  return [...rows].sort((a, b) => { const x = get(a, sort.k), y = get(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.d; });
}

/** Segona força de la secció (sense el PSC ni les llistes locals). */
function second(x: SectionResult): [FamilyId, number] {
  let best: [FamilyId, number] = ['ERC', 0];
  for (const [f, v] of Object.entries(x.votes) as [FamilyId, number][]) if (f !== FOCUS && f !== 'LOC' && f !== 'ALT' && v > best[1]) best = [f, v];
  return best;
}

type Metric = 'psc' | 'marge' | 'erc' | 'turnout' | 'ac' | 'vox' | 'pr';
const METRICS: { id: Metric; label: string }[] = [{ id: 'psc', label: 'Vot PSC' }, { id: 'marge', label: 'Marge 1a posició' }, { id: 'erc', label: 'ERC' }, { id: 'turnout', label: 'Participació' }, { id: 'ac', label: 'Aliança' }, { id: 'vox', label: 'Vox' }, ...(PRIORITY ? [{ id: 'pr' as Metric, label: 'Prioritat' }] : [])];

function MapBlock() {
  const color = useColor();
  const [m, setM] = useState<Metric>('psc');
  const [el, setEl] = useState<ElId>('M2023');
  const values = useMemo(() => Object.fromEntries(keys.map((k): [string, MapValue] => {
    const mu = SECTIONS.M2023[k], s = SECTIONS[el][k];
    const pv = mu.votes.PSC ?? 0, [f2, v2] = second(mu);
    const lab = EL.find((e) => e.id === el)!.label;
    if (m === 'psc') return [k, { v: share(s, 'PSC'), label: `PSC ${pct(share(s, 'PSC'))} · ${lab}`, detail: `${fmt(s.votes.PSC ?? 0)} vots · participació ${pct(turnout(s))}` }];
    if (m === 'marge') return [k, { v: share(mu, 'PSC') - share(mu, f2), label: `PSC ${signed(share(mu, 'PSC') - share(mu, f2))} p. sobre ${FAMILIES[f2].short}`, detail: `Municipals 2023: PSC ${fmt(pv)} · ${FAMILIES[f2].short} ${fmt(v2)} (${signed(pv - v2, 0)} vots)` }];
    if (m === 'erc') return [k, { v: share(s, 'ERC'), label: `ERC ${pct(share(s, 'ERC'))} · ${lab}`, detail: `${fmt(s.votes.ERC ?? 0)} vots · PSC ${pct(share(s, 'PSC'))}` }];
    if (m === 'turnout') return [k, { v: turnout(s), label: `Participació ${pct(turnout(s))} · ${lab}`, detail: `${fmt(s.voters)} votants de ${fmt(s.census)}` }];
    if (m === 'ac') { const a = SECTIONS.P2024[k]; return [k, { v: share(a, 'AC'), label: `Aliança ${pct(share(a, 'AC'))} · Parlament 24`, detail: `Municipals 2023: Junts ${pct(share(mu, 'JUN'))} · ERC ${pct(share(mu, 'ERC'))} · PP ${pct(share(mu, 'PP'))} · PSC ${pct(share(mu, 'PSC'))}` }]; }
    if (m === 'vox') return [k, { v: share(s, 'VOX'), label: `Vox ${pct(share(s, 'VOX'))} · ${lab}`, detail: `PSC ${pct(share(s, 'PSC'))} · participació ${pct(turnout(s))}` }];
    const pr = PRIORITY?.[k]?.priority;
    return [k, { v: pr ?? null, label: pr ? `Prioritat ${pr}` : 'Sense prioritat assignada' }];
  })), [m, el]);
  const byEl = m === 'psc' || m === 'erc' || m === 'turnout' || m === 'vox';
  const legend = { psc: '% PSC sobre vots vàlids', marge: 'punts PSC − segona força (municipals 2023)', erc: '% ERC sobre vots vàlids', turnout: '% participació', ac: '% Aliança Catalana · Parlament 2024', vox: '% Vox sobre vots vàlids', pr: 'prioritat (1 = màxima)' }[m];
  const note = {
    psc: 'On el PSC és més fort i on té més marge (2023: del 17% al 58% segons la secció).',
    marge: "Distància entre el PSC i la segona força de cada secció a les municipals de 2023. El PSC va ser primer en 70 de les 81 seccions; la segona força va ser el PP en 34, Junts en 26 i ERC en 20.",
    erc: "On és forta ERC, que va tenir l'alcaldia del 2019 al 2023 i és el principal adversari a l'esquerra.",
    turnout: 'On la participació és alta o baixa (2023: del 25% al 68% segons la secció). Les zones de baixa participació són on més es nota la mobilització.',
    ac: "On Aliança ja tenia vot el 2024 (6,8% a Lleida): coincideix amb les seccions fortes de Junts (correlació +0,40) i la CUP (+0,30) a les municipals de 2023, i és més feble on són forts Vox (−0,42) i el PSC (−0,33). 81 seccions: correlacions orientatives.",
    vox: 'On Vox és més fort a les municipals: seccions de participació baixa (correlació −0,53), sovint les mateixes on el PSC és fort (+0,39).',
    pr: 'Classificació interna de l’equip.',
  }[m];
  return (
    <section className="block" style={{ marginTop: 10 }}>
      <header><div><h2 className="sec">Mapa per secció censal</h2><p className="q">{note}</p></div>
        <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
          <div className="toggle" role="group" aria-label="Indicador">{METRICS.map((x) => <button key={x.id} aria-pressed={m === x.id} onClick={() => setM(x.id)}>{x.label}</button>)}</div>
          {byEl && <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div>}
        </div></header>
      <SectionMap values={values} color={m === 'turnout' ? 'var(--ink)' : m === 'ac' ? color('AC') : m === 'vox' ? color('VOX') : m === 'erc' ? color('ERC') : color(FOCUS)} legend={legend} reverse={m === 'pr'} />
      <p className="src">Geometries: INE, seccionat a 1 de gener de 2024 (les 81 seccions amb electors de les eleccions de 2019 a 2024). Les zones ratllades són territori sense electors (l'Horta i el terme rural, seccions XX-000). Participació calculada sobre el cens amb residents a l'estranger (CERA), com a la font. Colors en cinc classes (quintils, d'unes 16 seccions cadascuna). Resultats: Dades Obertes de Catalunya.</p>
    </section>
  );
}

function Duel() {
  const color = useColor();
  const [sort, set] = useState<Sort>({ k: 'marge', d: 1 });
  const rows = useMemo(() => keys.map((k) => {
    const a = SECTIONS.M2019[k], b = SECTIONS.M2023[k], v19 = a.votes.PSC ?? 0, v23 = b.votes.PSC ?? 0, [f2, n2] = second(b);
    return { k, v19, v23, d: v23 - v19, f2, n2, s2: FAMILIES[f2].short, marge: v23 - n2, erc: b.votes.ERC ?? 0, dt: turnout(b) - turnout(a), pr: PRIORITY?.[k]?.priority ?? 99 };
  }), []);
  const sorted = sortRows(rows, (r, k) => (r as unknown as Record<string, number | string>)[k], sort);
  const wins = rows.filter((r) => r.marge > 0).length, close = rows.filter((r) => Math.abs(r.marge) <= 25).length;
  const lost = rows.filter((r) => r.marge <= 0).length;
  const mx = Math.max(...rows.map((r) => Math.max(r.v23, r.n2)));
  return (
    <>
      <div className="kpis" style={{ marginTop: 0, borderTop: 0 }}>
        <div><b>{wins} de {rows.length}</b><span>seccions amb el PSC primer a les municipals de 2023</span></div>
        <div><b>{close}</b><span>seccions decidides per 25 vots o menys entre el PSC i la segona força</span></div>
        <div><b>{lost}</b><span>seccions on una altra llista va superar el PSC</span></div>
      </div>
      <div className="scroll" style={{ marginTop: 16 }}>
        <table className="tbl" style={{ minWidth: 760 }}>
          <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><th style={{ width: '22%' }}>PSC 2023 i 2a força</th><SortTh k="v23" l="PSC 23" sort={sort} set={set} /><SortTh k="s2" l="2a força" sort={sort} set={set} /><SortTh k="n2" l="Vots 2a" sort={sort} set={set} /><SortTh k="marge" l="Marge" sort={sort} set={set} /><SortTh k="d" l="PSC Δ 19→23" sort={sort} set={set} /><SortTh k="erc" l="ERC 23" sort={sort} set={set} /><SortTh k="dt" l="Δ particip." sort={sort} set={set} />{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
          <tbody>{sorted.map((r) => (
            <tr key={r.k}>
              <td className="num">{r.k}</td>
              <td><div style={{ position: 'relative', height: 18 }}><i style={{ position: 'absolute', left: 0, top: 2, height: 6, width: `${(100 * r.v23) / mx}%`, background: color(FOCUS) }} /><i style={{ position: 'absolute', left: 0, top: 10, height: 6, width: `${(100 * r.n2) / mx}%`, background: color(r.f2) }} /></div></td>
              <td>{fmt(r.v23)}</td><td><span className="dot" style={{ background: color(r.f2) }} />{r.s2}</td><td>{fmt(r.n2)}</td>
              <td className={r.marge > 0 ? 'pos' : r.marge < 0 ? 'neg' : ''}><b>{signed(r.marge, 0)}</b></td>
              <td>{signed(r.d, 0)}</td><td>{fmt(r.erc)}</td>
              <td>{signed(r.dt)} p.</td>{PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="src">Barra de dalt: vots del PSC a les municipals de 2023. Barra de baix: vots de la segona força de la secció. Δ particip. = participació 2023 menys participació 2019, en punts. Les 81 seccions mantenen el codi de 2019 a 2024. Dades agregades: no indiquen què ha fet cada votant. Font: Dades Obertes de Catalunya.</p>
    </>
  );
}

export function Geography() {
  const color = useColor();
  const [el, setEl] = useState<ElId>('M2023');
  const [sort, set] = useState<Sort>({ k: 'PSC', d: -1 });
  const cols = COLS.filter((f) => keys.some((k) => (SECTIONS[el][k].votes[f] ?? 0) > 0));
  const rows = useMemo(() => keys.map((k) => {
    const s = SECTIONS[el][k];
    return { k, census: s.census, t: turnout(s), sh: Object.fromEntries(COLS.map((f) => [f, share(s, f)])) as Record<FamilyId, number>, pr: PRIORITY?.[k]?.priority ?? 99 };
  }), [el]);
  const sorted = sortRows(rows, (r, k) => (k === 'k' ? r.k : k === 'census' ? r.census : k === 't' ? r.t : k === 'pr' ? r.pr : r.sh[k as FamilyId] ?? 0), sort);
  const max = Object.fromEntries(COLS.map((f) => [f, Math.max(...rows.map((r) => r.sh[f]))])) as Record<FamilyId, number>;
  return (
    <>
      <p className="eb">04 · ELECTORAL GEOGRAPHY</p>
      <MapBlock />
      <section className="block">
        <header><div><h2 className="sec">On es decideix la primera posició</h2>
          <p className="q">Per secció censal, el vot del PSC a les municipals de 2019 i de 2023, la segona força de cada secció i el marge. Ordena per qualsevol columna.</p></div></header>
        <Duel />
      </section>
      <section className="block">
        <header><div><h2 className="sec">Resultats per secció censal</h2>
          <p className="q">81 seccions, resultats oficials agregats. Ordena per qualsevol columna.</p></div>
          <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div></header>
        <div className="scroll">
          <table className="tbl" style={{ minWidth: 820 }}>
            <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><SortTh k="census" l="Cens" sort={sort} set={set} /><SortTh k="t" l="Particip." sort={sort} set={set} />{cols.map((f) => <Fragment key={f}><SortTh k={f} l={FAMILIES[f].short} sort={sort} set={set} /></Fragment>)}{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
            <tbody>{sorted.map((r) => (
              <tr key={r.k}>
                <td className="num">{r.k}</td><td>{fmt(r.census)}</td><td>{pct(r.t)}</td>
                {cols.map((f) => <td key={f} style={{ position: 'relative' }}><i style={{ position: 'absolute', left: 4, right: 4, bottom: 4, height: 3, background: color(f), opacity: 0.25, transformOrigin: 'left', transform: `scaleX(${max[f] ? r.sh[f] / max[f] : 0})` }} />{pct(r.sh[f])}</td>)}
                {PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="src">Font: Dades Obertes de Catalunya (Generalitat), conjunts ntc4-rnwr i irrv-2mfc. % sobre vots vàlids. Secció = districte-secció. Lleida manté les mateixes 81 seccions amb electors des del 2019. {PRIORITY ? 'Prioritat: classificació interna de l’equip.' : ''}</p>
      </section>
    </>
  );
}
