import { Fragment, useMemo, useState } from 'react';
import { SECTIONS, type SectionResult } from '../../data/elections';
import { FAMILIES, FOCUS, type FamilyId } from '../../data/families';
import { useColor, fmt, pct, signed } from '../format';
import { SectionMap, type MapValue } from '../charts/SectionMap';

// Dades internes opcionals (prioritat de l'equip): només existeixen en local, fora del repositori.
const PRIV = import.meta.glob('../../../private/sections-priority.json', { eager: true, import: 'default' }) as Record<string, Record<string, { priority: number }>>;
const PRIORITY = Object.values(PRIV)[0] ?? null;

type ElId = 'M2019' | 'M2023' | 'G2023' | 'P2024' | 'G2026';
const EL: { id: ElId; label: string }[] = [{ id: 'M2019', label: 'Municipals 19' }, { id: 'M2023', label: 'Municipals 23' }, { id: 'G2023', label: 'Generals 23J' }, { id: 'P2024', label: 'Parlament 24' }, { id: 'G2026', label: 'Generals 29N' }];
const COLS: FamilyId[] = ['ERC', 'PSC', 'COM', 'JUN', 'AC', 'VOX', 'PP', 'CUP', 'CS', 'LOC'];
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

type Metric = 'erc' | 'duel' | 'com' | 'turnout' | 'ac' | 'vox' | 'pr';
const METRICS: { id: Metric; label: string }[] = [{ id: 'erc', label: 'Vot ERC' }, { id: 'duel', label: 'Duel ERC–PSC' }, { id: 'com', label: 'Comuns' }, { id: 'turnout', label: 'Participació' }, { id: 'ac', label: 'Aliança' }, { id: 'vox', label: 'Vox' }, ...(PRIORITY ? [{ id: 'pr' as Metric, label: 'Prioritat' }] : [])];

function MapBlock() {
  const color = useColor();
  const [m, setM] = useState<Metric>('erc');
  const [el, setEl] = useState<ElId>('M2023');
  const values = useMemo(() => Object.fromEntries(keys.map((k): [string, MapValue] => {
    const m19 = SECTIONS.M2019[k], mu = SECTIONS.M2023[k], s = SECTIONS[el][k];
    const ev = mu.votes.ERC ?? 0, e19 = m19.votes.ERC ?? 0, pv = mu.votes.PSC ?? 0, gv = mu.votes.COM ?? 0;
    const lab = EL.find((e) => e.id === el)!.label;
    if (m === 'erc') return [k, { v: share(s, 'ERC'), label: `ERC ${pct(share(s, 'ERC'))} · ${lab}`, detail: `${fmt(s.votes.ERC ?? 0)} vots · participació ${pct(turnout(s))}` }];
    if (m === 'duel') return [k, { v: share(mu, 'ERC') - share(mu, 'PSC'), label: `ERC ${signed(share(mu, 'ERC') - share(mu, 'PSC'))} p. sobre el PSC`, detail: `Municipals 2023: ERC ${fmt(ev)} · PSC ${fmt(pv)} (${signed(ev - pv, 0)} vots)` }];
    if (m === 'com') return [k, { v: share(mu, 'COM'), label: `Comuns ${pct(share(mu, 'COM'))} · ${fmt(gv)} vots`, detail: `Municipals 2023 · ERC ${fmt(ev)} (2019: ${fmt(e19)}) · PSC ${fmt(pv)}` }];
    if (m === 'turnout') return [k, { v: turnout(s), label: `Participació ${pct(turnout(s))} · ${lab}`, detail: `${fmt(s.voters)} votants de ${fmt(s.census)}` }];
    if (m === 'ac') { const a = SECTIONS.P2024[k]; return [k, { v: share(a, 'AC'), label: `Aliança ${pct(share(a, 'AC'))} · Parlament 24`, detail: `Municipals 2023: ERC ${pct(share(mu, 'ERC'))} · Junts ${pct(share(mu, 'JUN'))} · Comuns ${pct(share(mu, 'COM'))} · PSC ${pct(share(mu, 'PSC'))}` }]; }
    if (m === 'vox') return [k, { v: share(s, 'VOX'), label: `Vox ${pct(share(s, 'VOX'))} · ${lab}`, detail: `PSC ${pct(share(s, 'PSC'))} · participació ${pct(turnout(s))}` }];
    const pr = PRIORITY?.[k]?.priority;
    return [k, { v: pr ?? null, label: pr ? `Prioritat ${pr}` : 'Sense prioritat assignada' }];
  })), [m, el]);
  const byEl = m === 'erc' || m === 'turnout' || m === 'vox';
  const legend = { erc: '% ERC sobre vots vàlids', duel: 'punts ERC − PSC (municipals 2023)', com: '% Comuns (municipals 2023)', turnout: '% participació', ac: '% Aliança Catalana · Parlament 2024', vox: '% Vox sobre vots vàlids', pr: 'prioritat (1 = màxima)' }[m];
  const note = {
    erc: 'On ERC és més forta i on té més marge.',
    duel: "Distància entre ERC i el PSC a les municipals de 2023, secció per secció. El PSC va treure 4.913 vots més que ERC a tota la ciutat i va guanyar a les 31 seccions: el mapa mostra on la distància és més curta.",
    com: "On és fort Mollet en Comú, que dona suport al govern del PSC (2.308 vots el 2023, 12,3%, 3 regidors). ERC el va superar en 24 de les 31 seccions: és la disputa per la segona posició.",
    turnout: 'On la participació és alta o baixa. Les zones de baixa participació són on més es nota la mobilització.',
    ac: "On Aliança ja tenia vot el 2024 (1,6% a Mollet): coincideix amb les seccions fortes d'ERC (correlació +0,39) i Junts (+0,26) a les municipals de 2023, i és més feble on són forts el PP (−0,41) i el PSC (−0,24). 31 seccions: correlacions orientatives.",
    vox: 'On Vox és més fort a les municipals: seccions de participació més baixa (correlació −0,23). Amb el PSC municipal, gairebé no hi ha relació (−0,18).',
    pr: 'Classificació interna de l’equip.',
  }[m];
  return (
    <section className="block" style={{ marginTop: 10 }}>
      <header><div><h2 className="sec">Mapa per secció censal</h2><p className="q">{note}</p></div>
        <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
          <div className="toggle" role="group" aria-label="Indicador">{METRICS.map((x) => <button key={x.id} aria-pressed={m === x.id} onClick={() => setM(x.id)}>{x.label}</button>)}</div>
          {byEl && <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div>}
        </div></header>
      <SectionMap values={values} color={m === 'turnout' ? 'var(--ink)' : m === 'ac' ? color('AC') : m === 'vox' ? color('VOX') : color(FOCUS)} legend={legend} reverse={m === 'pr'} year={byEl && el === 'G2026' ? 2026 : 2024} />
      <p className="src">Geometries: INE, seccionat a 1 de gener de 2024 (les 31 seccions amb electors de les eleccions de 2019 a 2024). Les zones ratllades són territori sense electors. Participació calculada sobre el cens amb residents a l'estranger (CERA), com a la font. Colors en cinc classes (quintils, d'unes 6 seccions cadascuna). Resultats: Dades Obertes de Catalunya.{byEl && el === 'G2026' ? ' Generals 29N: seccionat INE de 2026 i recompte del Congrés mesa a mesa (fitxer de l’escrutini de la circumscripció de Barcelona, 1/12/2026) sumat per secció; sense vot exterior (CERA) i participació sobre el cens de les meses.' : ''}</p>
    </section>
  );
}

function Duel() {
  const color = useColor();
  const [sort, set] = useState<Sort>({ k: 'duel', d: 1 });
  const rows = useMemo(() => keys.map((k) => {
    const a = SECTIONS.M2019[k], b = SECTIONS.M2023[k], v19 = a.votes.ERC ?? 0, v23 = b.votes.ERC ?? 0;
    return { k, v19, v23, d: v23 - v19, psc: b.votes.PSC ?? 0, duel: v23 - (b.votes.PSC ?? 0), com: b.votes.COM ?? 0, dt: turnout(b) - turnout(a), pr: PRIORITY?.[k]?.priority ?? 99 };
  }), []);
  const sorted = sortRows(rows, (r, k) => (r as unknown as Record<string, number | string>)[k], sort);
  const wins = rows.filter((r) => r.duel > 0).length, close = rows.filter((r) => Math.abs(r.duel) <= 10).length;
  const com = rows.reduce((a, r) => a + r.com, 0), duel = rows.reduce((a, r) => a + r.duel, 0);
  const mx = Math.max(...rows.map((r) => Math.max(r.v19, r.v23, r.psc)));
  return (
    <>
      <div className="kpis" style={{ marginTop: 0, borderTop: 0 }}>
        <div><b>{signed(duel, 0)}</b><span>vots d'ERC respecte del PSC a les municipals de 2023 (negatiu: per darrere)</span></div>
        <div><b>{wins} de {rows.length}</b><span>seccions on ERC va guanyar el PSC ({close} decidides per 10 vots o menys)</span></div>
        <div><b>{fmt(com)}</b><span>vots de Mollet en Comú el 2023, suport del govern</span></div>
      </div>
      <div className="scroll" style={{ marginTop: 16 }}>
        <table className="tbl" style={{ minWidth: 760 }}>
          <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><th style={{ width: '24%' }}>ERC 2023 i PSC 2023</th><SortTh k="v23" l="ERC 23" sort={sort} set={set} /><SortTh k="psc" l="PSC 23" sort={sort} set={set} /><SortTh k="duel" l="ERC − PSC" sort={sort} set={set} /><SortTh k="d" l="ERC Δ 19→23" sort={sort} set={set} /><SortTh k="com" l="Comuns 23" sort={sort} set={set} /><SortTh k="dt" l="Δ particip." sort={sort} set={set} />{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
          <tbody>{sorted.map((r) => (
            <tr key={r.k}>
              <td className="num">{r.k}</td>
              <td><div style={{ position: 'relative', height: 18 }}><i style={{ position: 'absolute', left: 0, top: 2, height: 6, width: `${(100 * r.v23) / mx}%`, background: color(FOCUS) }} /><i style={{ position: 'absolute', left: 0, top: 10, height: 6, width: `${(100 * r.psc) / mx}%`, background: color('PSC') }} /></div></td>
              <td>{fmt(r.v23)}</td><td>{fmt(r.psc)}</td>
              <td className={r.duel > 0 ? 'pos' : r.duel < 0 ? 'neg' : ''}><b>{signed(r.duel, 0)}</b></td>
              <td>{signed(r.d, 0)}</td><td>{fmt(r.com)}</td>
              <td>{signed(r.dt)} p.</td>{PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="src">Barra de dalt: vots d'ERC a les municipals de 2023. Barra de baix: vots del PSC. Δ particip. = participació 2023 menys participació 2019, en punts. Les 31 seccions mantenen el codi de 2019 a 2024. Dades agregades: no indiquen què ha fet cada votant. Font: Dades Obertes de Catalunya.</p>
    </>
  );
}

export function Geography() {
  const color = useColor();
  const [el, setEl] = useState<ElId>('M2023');
  const [sort, set] = useState<Sort>({ k: 'ERC', d: -1 });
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
          <p className="q">Per secció censal, el vot d'ERC a les municipals de 2019 i de 2023, el duel amb el PSC i el vot de Mollet en Comú. Ordena per qualsevol columna.</p></div></header>
        <Duel />
      </section>
      <section className="block">
        <header><div><h2 className="sec">Resultats per secció censal</h2>
          <p className="q">31 seccions, resultats oficials agregats. Ordena per qualsevol columna.</p></div>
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
        <p className="src">Font: Dades Obertes de Catalunya (Generalitat), conjunts ntc4-rnwr i irrv-2mfc. % sobre vots vàlids. Secció = districte-secció. Mollet manté les mateixes 31 seccions des del 2019. {PRIORITY ? 'Prioritat: classificació interna de l’equip.' : ''}</p>
      </section>
    </>
  );
}
