import { Fragment, useMemo, useState } from 'react';
import { SECTIONS, type SectionResult } from '../../data/elections';
import { FAMILIES, type FamilyId } from '../../data/families';
import { useColor, fmt, pct, signed } from '../format';
import { SectionMap, type MapValue } from '../charts/SectionMap';

// Dades internes opcionals (prioritat de l'equip): només existeixen en local, fora del repositori.
const PRIV = import.meta.glob('../../../private/sections-priority.json', { eager: true, import: 'default' }) as Record<string, Record<string, { priority: number }>>;
const PRIORITY = Object.values(PRIV)[0] ?? null;

type ElId = 'M2023' | 'G2023' | 'P2024' | 'G2026';
const EL: { id: ElId; label: string }[] = [{ id: 'M2023', label: 'Municipals 23' }, { id: 'G2023', label: 'Generals 23J' }, { id: 'P2024', label: 'Parlament 24' }, { id: 'G2026', label: 'Generals 29N' }];
const COLS: FamilyId[] = ['PSC', 'ERC', 'JUN', 'PRI', 'PP', 'VOX', 'CUP', 'COM'];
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

type Metric = 'psc' | 'bossa' | 'ret' | 'turnout' | 'ac' | 'vox' | 'pr';
const METRICS: { id: Metric; label: string }[] = [{ id: 'psc', label: 'Vot PSC' }, { id: 'bossa', label: 'Bossa PSC' }, { id: 'ret', label: 'Retenció' }, { id: 'turnout', label: 'Participació' }, { id: 'ac', label: 'Aliança' }, { id: 'vox', label: 'Vox' }, ...(PRIORITY ? [{ id: 'pr' as Metric, label: 'Prioritat' }] : [])];

function MapBlock() {
  const color = useColor();
  const [m, setM] = useState<Metric>('psc');
  const [el, setEl] = useState<ElId>('M2023');
  const values = useMemo(() => Object.fromEntries(keys.map((k): [string, MapValue] => {
    const g = SECTIONS.G2023[k], mu = SECTIONS.M2023[k], s = SECTIONS[el][k];
    const gv = g.votes.PSC ?? 0, mv = mu.votes.PSC ?? 0;
    if (m === 'psc') return [k, { v: share(s, 'PSC'), label: `PSC ${pct(share(s, 'PSC'))} · ${EL.find((e) => e.id === el)!.label}`, detail: `${fmt(s.votes.PSC ?? 0)} vots · participació ${pct(turnout(s))}` }];
    if (m === 'bossa') return [k, { v: gv - mv, label: `Bossa: ${fmt(gv - mv)} vots`, detail: `PSC ${fmt(gv)} al 23J i ${fmt(mv)} al 28M` }];
    if (m === 'ret') return [k, { v: (100 * mv) / gv, label: `Retenció ${pct((100 * mv) / gv, 0)}`, detail: `vot municipal / vot general del PSC (2023)` }];
    if (m === 'turnout') return [k, { v: turnout(s), label: `Participació ${pct(turnout(s))} · ${EL.find((e) => e.id === el)!.label}`, detail: `${fmt(s.voters)} votants de ${fmt(s.census)}` }];
    if (m === 'ac') { const a = SECTIONS.P2024[k]; return [k, { v: share(a, 'AC'), label: `Aliança ${pct(share(a, 'AC'))} · Parlament 24`, detail: `Junts ${pct(share(a, 'JUN'))} · Primàries 2023 ${pct(share(mu, 'PRI'))} · PSC 2023 ${pct(share(mu, 'PSC'))}` }]; }
    if (m === 'vox') return [k, { v: share(s, 'VOX'), label: `Vox ${pct(share(s, 'VOX'))} · ${EL.find((e) => e.id === el)!.label}`, detail: `PSC ${pct(share(s, 'PSC'))} · participació ${pct(turnout(s))}` }];
    const pr = PRIORITY?.[k]?.priority;
    return [k, { v: pr ?? null, label: pr ? `Prioritat ${pr}` : 'Sense prioritat assignada' }];
  })), [m, el]);
  const byEl = m === 'psc' || m === 'turnout' || m === 'vox';
  const legend = { psc: '% PSC sobre vots vàlids', bossa: 'vots del PSC 23J − 28M', ret: '% del vot general del PSC retingut a les municipals', turnout: '% participació', ac: '% Aliança Catalana · Parlament 2024', vox: '% Vox sobre vots vàlids', pr: 'prioritat (1 = màxima)' }[m];
  const note = { psc: 'On el PSC és més fort i on té més marge.', bossa: 'On hi ha més electors que voten PSC a l’Estat però no a l’Ajuntament. És el mapa de la mobilització.', ret: 'On el vot socialista aguanta millor a les municipals i on s’escapa.', turnout: 'On la participació és alta o baixa. Les zones de baixa participació són on més es nota la mobilització.', ac: 'On Aliança ja tenia vot el 2024: coincideix amb les seccions fortes de Junts i Primàries (correlació +0,63 i +0,55). És on el PSC del centre està més exposat.', vox: 'On Vox és més fort: seccions de vot socialista alt i participació baixa (correlació +0,76 amb el PSC municipal). És el front obrer.', pr: 'Classificació interna de l’equip.' }[m];
  return (
    <section className="block" style={{ marginTop: 10 }}>
      <header><div><h2 className="sec">Mapa per secció censal</h2><p className="q">{note}</p></div>
        <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
          <div className="toggle" role="group" aria-label="Indicador">{METRICS.map((x) => <button key={x.id} aria-pressed={m === x.id} onClick={() => setM(x.id)}>{x.label}</button>)}</div>
          {byEl && <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div>}
        </div></header>
      <SectionMap values={values} color={m === 'turnout' ? 'var(--ink)' : m === 'ac' ? color('AC') : m === 'vox' ? color('VOX') : color('PSC')} legend={legend} reverse={m === 'pr'} year={byEl && el === 'G2026' ? 2026 : 2024} />
      <p className="src">Geometries: INE, seccionat a 1 de gener de 2024 (les 35 seccions de les eleccions de 2015 a 2024). Les zones ratllades (seccions X-000) són territori sense electors. Colors en cinc classes amb el mateix nombre de seccions (quintils). Resultats: Dades Obertes de Catalunya.{byEl && el === 'G2026' ? ' Generals 29N: seccionat INE de 2026 i recompte del Congrés mesa a mesa (fitxer de l’escrutini de la circumscripció de Barcelona, 1/12/2026) sumat per secció; sense vot exterior (CERA) i participació sobre el cens de les meses.' : ''}</p>
    </section>
  );
}

function Bossa() {
  const color = useColor();
  const [sort, set] = useState<Sort>({ k: 'bossa', d: -1 });
  const rows = useMemo(() => keys.map((k) => {
    const g = SECTIONS.G2023[k], m = SECTIONS.M2023[k], gv = g.votes.PSC ?? 0, mv = m.votes.PSC ?? 0;
    return { k, gv, mv, bossa: gv - mv, ret: (100 * mv) / gv, dt: turnout(g) - turnout(m), pr: PRIORITY?.[k]?.priority ?? 99 };
  }), []);
  const sorted = sortRows(rows, (r, k) => (r as unknown as Record<string, number | string>)[k], sort);
  const total = rows.reduce((a, r) => a + r.bossa, 0);
  const top10 = [...rows].sort((a, b) => b.bossa - a.bossa).slice(0, 10).reduce((a, r) => a + r.bossa, 0);
  const ret = (100 * rows.reduce((a, r) => a + r.mv, 0)) / rows.reduce((a, r) => a + r.gv, 0);
  const mx = Math.max(...rows.map((r) => r.gv));
  return (
    <>
      <div className="kpis" style={{ marginTop: 0, borderTop: 0 }}>
        <div><b>{fmt(total)}</b><span>vots del PSC el 23J que no van ser vot del PSC el 28M</span></div>
        <div><b>{pct((100 * top10) / total, 0)}</b><span>de la bossa és a les 10 seccions on és més gran</span></div>
        <div><b>{pct(ret, 0)}</b><span>retenció: vot municipal / vot general del PSC</span></div>
      </div>
      <div className="scroll" style={{ marginTop: 16 }}>
        <table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><th style={{ width: '28%' }}>Vot PSC 23J → 28M</th><SortTh k="gv" l="23J" sort={sort} set={set} /><SortTh k="mv" l="28M" sort={sort} set={set} /><SortTh k="bossa" l="Bossa" sort={sort} set={set} /><SortTh k="ret" l="Retenció" sort={sort} set={set} /><SortTh k="dt" l="Δ particip." sort={sort} set={set} />{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
          <tbody>{sorted.map((r) => (
            <tr key={r.k}>
              <td className="num">{r.k}</td>
              <td><div style={{ position: 'relative', height: 14 }}><i style={{ position: 'absolute', left: 0, top: 3, height: 8, width: `${(100 * r.gv) / mx}%`, background: color('PSC'), opacity: 0.22 }} /><i style={{ position: 'absolute', left: 0, top: 3, height: 8, width: `${(100 * r.mv) / mx}%`, background: color('PSC') }} /></div></td>
              <td>{fmt(r.gv)}</td><td>{fmt(r.mv)}</td><td><b>{fmt(r.bossa)}</b></td><td>{pct(r.ret, 0)}</td>
              <td>{signed(r.dt)} p.</td>{PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="src">Barra clara: vot del PSC a les generals del 23J de 2023. Barra fosca: vot del PSC a les municipals del 28M de 2023. Bossa = diferència en vots. Δ particip. = participació a les generals menys participació a les municipals, en punts. Dades agregades: no indiquen què ha fet cada votant. Font: Dades Obertes de Catalunya (generals sense vot exterior).</p>
    </>
  );
}

export function Geography() {
  const color = useColor();
  const [el, setEl] = useState<ElId>('M2023');
  const [sort, set] = useState<Sort>({ k: 'PSC', d: -1 });
  const rows = useMemo(() => keys.map((k) => {
    const s = SECTIONS[el][k];
    return { k, census: s.census, t: turnout(s), sh: Object.fromEntries(COLS.map((f) => [f, share(s, f)])) as Record<FamilyId, number>, pr: PRIORITY?.[k]?.priority ?? 99 };
  }), [el]);
  const sorted = sortRows(rows, (r, k) => (k === 'k' ? r.k : k === 'census' ? r.census : k === 't' ? r.t : k === 'pr' ? r.pr : r.sh[k as FamilyId]), sort);
  const max = Object.fromEntries(COLS.map((f) => [f, Math.max(...rows.map((r) => r.sh[f]))])) as Record<FamilyId, number>;
  return (
    <>
      <p className="eb">04 · ELECTORAL GEOGRAPHY</p>
      <MapBlock />
      <section className="block">
        <header><div><h2 className="sec">On és la bossa de vot socialista</h2>
          <p className="q">Per secció censal, el vot del PSC a les generals i a les municipals de 2023. Les seccions amb més bossa són on més electors voten PSC a l'Estat però no a l'Ajuntament.</p></div></header>
        <Bossa />
      </section>
      <section className="block">
        <header><div><h2 className="sec">Resultats per secció censal</h2>
          <p className="q">35 seccions, resultats oficials agregats. Ordena per qualsevol columna.</p></div>
          <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div></header>
        <div className="scroll">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><SortTh k="census" l="Cens" sort={sort} set={set} /><SortTh k="t" l="Particip." sort={sort} set={set} />{COLS.map((f) => <Fragment key={f}><SortTh k={f} l={FAMILIES[f].short} sort={sort} set={set} /></Fragment>)}{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
            <tbody>{sorted.map((r) => (
              <tr key={r.k}>
                <td className="num">{r.k}</td><td>{fmt(r.census)}</td><td>{pct(r.t)}</td>
                {COLS.map((f) => <td key={f} style={{ position: 'relative' }}><i style={{ position: 'absolute', left: 4, right: 4, bottom: 4, height: 3, background: color(f), opacity: 0.25, transformOrigin: 'left', transform: `scaleX(${max[f] ? r.sh[f] / max[f] : 0})` }} />{pct(r.sh[f])}</td>)}
                {PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="src">Font: Dades Obertes de Catalunya (Generalitat), conjunts ntc4-rnwr i irrv-2mfc. % sobre vots vàlids. Secció = districte-secció. Granollers manté les mateixes 35 seccions des del 2015. {PRIORITY ? 'Prioritat: classificació interna de l’equip.' : ''}</p>
      </section>
    </>
  );
}
