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
const COLS: FamilyId[] = ['ERC', 'PP', 'PSC', 'COM', 'GBE', 'GER', 'JUN', 'VOX', 'AC', 'CUP', 'CS'];
const valid = (s: SectionResult) => s.voters - s.null;
const share = (s: SectionResult | undefined, f: FamilyId) => (s ? (100 * (s.votes[f] ?? 0)) / valid(s) : 0);
const turnout = (s: SectionResult | undefined) => (s ? (100 * s.voters) / s.census : NaN);
const keys = Object.keys(SECTIONS.M2023).sort();
type Sort = { k: string; d: 1 | -1 };

function SortTh({ k, l, sort, set }: { k: string; l: string; sort: Sort; set: (s: Sort) => void }) {
  return <th><button onClick={() => set({ k, d: sort.k === k ? (-sort.d as 1 | -1) : -1 })} style={{ border: 0, background: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: 0 }}>{l}{sort.k === k ? (sort.d === -1 ? ' ↓' : ' ↑') : ''}</button></th>;
}
function sortRows<T>(rows: T[], get: (r: T, k: string) => number | string, sort: Sort) {
  return [...rows].sort((a, b) => { const x = get(a, sort.k), y = get(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.d; });
}

type Metric = 'erc' | 'gap' | 'pp' | 'gbe' | 'turnout' | 'ac' | 'vox' | 'pr';
const METRICS: { id: Metric; label: string }[] = [{ id: 'erc', label: 'Vot ERC' }, { id: 'gap', label: 'ERC generals − municipals' }, { id: 'pp', label: 'Vot PP' }, { id: 'gbe', label: 'Guanyem' }, { id: 'turnout', label: 'Participació' }, { id: 'ac', label: 'Aliança' }, { id: 'vox', label: 'Vox' }, ...(PRIORITY ? [{ id: 'pr' as Metric, label: 'Prioritat' }] : [])];

function MapBlock() {
  const color = useColor();
  const [m, setM] = useState<Metric>('erc');
  const [el, setEl] = useState<ElId>('M2023');
  const values = useMemo(() => Object.fromEntries(keys.map((k): [string, MapValue] => {
    const mu = SECTIONS.M2023[k], g = SECTIONS.G2023[k], s = SECTIONS[el][k];
    const ev = mu.votes.ERC ?? 0, gv = g.votes.ERC ?? 0;
    const lab = EL.find((e) => e.id === el)!.label;
    if (!s) return [k, { v: null, label: `Secció creada després de ${lab}` }];
    if (m === 'erc') return [k, { v: share(s, 'ERC'), label: `ERC ${pct(share(s, 'ERC'))} · ${lab}`, detail: `${fmt(s.votes.ERC ?? 0)} vots · participació ${pct(turnout(s))}` }];
    if (m === 'gap') return [k, { v: gv - ev, label: `${signed(gv - ev, 0)} vots: ERC 23J ${fmt(gv)} · municipals ${fmt(ev)}`, detail: `ERC ${pct(share(g, 'ERC'))} a les generals i ${pct(share(mu, 'ERC'))} a les municipals · PP municipal ${pct(share(mu, 'PP'))}` }];
    if (m === 'pp') return [k, { v: share(s, 'PP'), label: `PP ${pct(share(s, 'PP'))} · ${lab}`, detail: `${fmt(s.votes.PP ?? 0)} vots · participació ${pct(turnout(s))}` }];
    if (m === 'gbe') return [k, { v: share(mu, 'GBE'), label: `Guanyem ${pct(share(mu, 'GBE'))} · municipals 2023`, detail: `${fmt(mu.votes.GBE ?? 0)} vots · ERC ${pct(share(mu, 'ERC'))} · Comuns ${pct(share(mu, 'COM'))}` }];
    if (m === 'turnout') return [k, { v: turnout(s), label: `Participació ${pct(turnout(s))} · ${lab}`, detail: `${fmt(s.voters)} votants de ${fmt(s.census)}` }];
    if (m === 'ac') { const a = SECTIONS.P2024[k]; return [k, { v: share(a, 'AC'), label: `Aliança ${pct(share(a, 'AC'))} · Parlament 24`, detail: `Municipals 2023: Junts ${pct(share(mu, 'JUN'))} · Guanyem ${pct(share(mu, 'GBE'))} · ERC ${pct(share(mu, 'ERC'))} · PP ${pct(share(mu, 'PP'))}` }]; }
    if (m === 'vox') return [k, { v: share(s, 'VOX'), label: `Vox ${pct(share(s, 'VOX'))} · ${lab}`, detail: `PP ${pct(share(s, 'PP'))} · participació ${pct(turnout(s))}` }];
    const pr = PRIORITY?.[k]?.priority;
    return [k, { v: pr ?? null, label: pr ? `Prioritat ${pr}` : 'Sense prioritat assignada' }];
  })), [m, el]);
  const byEl = m === 'erc' || m === 'pp' || m === 'turnout' || m === 'vox';
  const legend = { erc: '% ERC sobre vots vàlids', gap: 'vots ERC 23J − vots ERC municipals 2023', pp: '% PP sobre vots vàlids', gbe: '% Guanyem (municipals 2023)', turnout: '% participació', ac: '% Aliança Catalana · Parlament 2024', vox: '% Vox sobre vots vàlids', pr: 'prioritat (1 = màxima)' }[m];
  const note = {
    erc: "On ERC és més forta i on té més marge. Municipals 2023: del 1,7% al 26,7% segons la secció; per sota del 5% en 49 de les 149.",
    gap: "Vot d'ERC a les generals del 23J que no va arribar a les municipals de dos mesos abans: 2.667 vots en total (9.515 contra 6.848), positiu en 123 de les 149 seccions. És el vot propi més a l'abast.",
    pp: "On és fort Albiol: per sobre del 50% en 116 de les 149 seccions a les municipals de 2023 (del 21% al 74%). El vot d'ERC i el del PP estan molt oposats per secció (correlació −0,87).",
    gbe: "On és fort Guanyem (6,1% el 2023). Coincideix amb el vot d'ERC (correlació +0,72 per secció): és el competidor més proper d'ERC al territori.",
    turnout: 'On la participació és alta o baixa (municipals 2023: del 26% al 72%). Les zones de baixa participació són on més es nota la mobilització.',
    ac: "On Aliança tenia vot el 2024 (1,8% a Badalona, màxim 5%): seccions on són forts Junts (+0,68), Guanyem (+0,68) i ERC (+0,61). Més feble on el PP (−0,58) i el PSC (−0,54) són forts. Correlacions ecològiques: no indiquen què ha fet cada votant.",
    vox: "On Vox és més fort. A les generals del 23J, més vot de Vox on la participació és baixa (correlació −0,62). A les municipals, el vot de Vox va gairebé sencer al PP d'Albiol (1,3%).",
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
      <p className="src">Geometries: INE, seccionat a 1 de gener de 2024 (les 149 seccions de les eleccions de 2023 i 2024). Les zones ratllades (01-000 a 09-000) són territori sense electors. Municipals 2019: 145 seccions; 03-015, 04-017, 05-008 i 08-014 es van crear després i surten en blanc. Participació calculada sobre el cens amb residents a l'estranger (CERA), com a la font. Colors en cinc classes (quintils). Resultats: Dades Obertes de Catalunya.{byEl && el === 'G2026' ? ' Generals 29N: seccionat INE de 2026 i recompte del Congrés mesa a mesa (fitxer de l’escrutini de la circumscripció de Barcelona, 1/12/2026) sumat per secció; sense vot exterior (CERA) i participació sobre el cens de les meses.' : ''}</p>
    </section>
  );
}

function Gap() {
  const color = useColor();
  const [sort, set] = useState<Sort>({ k: 'gap', d: -1 });
  const rows = useMemo(() => keys.map((k) => {
    const a = SECTIONS.M2019[k], b = SECTIONS.M2023[k], g = SECTIONS.G2023[k], v23 = b.votes.ERC ?? 0, g23 = g.votes.ERC ?? 0;
    return { k, v23, g23, gap: g23 - v23, sh: share(b, 'ERC'), pp: share(b, 'PP'), gbe: b.votes.GBE ?? 0, dt: a ? turnout(b) - turnout(a) : NaN, pr: PRIORITY?.[k]?.priority ?? 99 };
  }), []);
  const sorted = sortRows(rows, (r, k) => (r as unknown as Record<string, number | string>)[k], sort);
  const pos = rows.filter((r) => r.gap > 0).length, under = rows.filter((r) => r.sh < 5).length;
  const gap = rows.reduce((a, r) => a + r.gap, 0), top20 = [...rows].sort((a, b) => b.gap - a.gap).slice(0, 20).reduce((a, r) => a + r.gap, 0);
  const mx = Math.max(...rows.map((r) => Math.max(r.v23, r.g23)));
  return (
    <>
      <div className="kpis k4" style={{ marginTop: 0, borderTop: 0 }}>
        <div><b>{signed(gap, 0)}</b><span>vots d'ERC al 23J per sobre de les municipals de maig de 2023</span></div>
        <div><b>{pos} de {rows.length}</b><span>seccions on ERC va tenir més vots a les generals que a les municipals</span></div>
        <div><b>{fmt(top20)}</b><span>vots de diferència a les 20 seccions amb més marge</span></div>
        <div><b>{under}</b><span>seccions amb ERC per sota del 5% a les municipals</span></div>
      </div>
      <div className="scroll tall" style={{ marginTop: 16 }}>
        <table className="tbl" style={{ minWidth: 760 }}>
          <thead><tr><SortTh k="k" l="Secció" sort={sort} set={set} /><th style={{ width: '22%' }}>ERC generals i municipals</th><SortTh k="g23" l="ERC 23J" sort={sort} set={set} /><SortTh k="v23" l="ERC mun. 23" sort={sort} set={set} /><SortTh k="gap" l="Diferència" sort={sort} set={set} /><SortTh k="sh" l="% ERC mun." sort={sort} set={set} /><SortTh k="pp" l="% PP mun." sort={sort} set={set} /><SortTh k="gbe" l="Guanyem 23" sort={sort} set={set} /><SortTh k="dt" l="Δ particip." sort={sort} set={set} />{PRIORITY && <SortTh k="pr" l="Prioritat" sort={sort} set={set} />}</tr></thead>
          <tbody>{sorted.map((r) => (
            <tr key={r.k}>
              <td className="num">{r.k}</td>
              <td><div style={{ position: 'relative', height: 18 }}><i style={{ position: 'absolute', left: 0, top: 2, height: 6, width: `${(100 * r.g23) / mx}%`, background: 'var(--ink2)', opacity: 0.5 }} /><i style={{ position: 'absolute', left: 0, top: 10, height: 6, width: `${(100 * r.v23) / mx}%`, background: color(FOCUS) }} /></div></td>
              <td>{fmt(r.g23)}</td><td>{fmt(r.v23)}</td>
              <td className={r.gap > 0 ? 'pos' : r.gap < 0 ? 'neg' : ''}><b>{signed(r.gap, 0)}</b></td>
              <td>{pct(r.sh)}</td><td>{pct(r.pp)}</td><td>{fmt(r.gbe)}</td>
              <td>{Number.isFinite(r.dt) ? `${signed(r.dt)} p.` : '–'}</td>{PRIORITY && <td>{r.pr === 99 ? '–' : r.pr}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="src">Barra de dalt (gris): vots d'ERC a les generals del 23J. Barra de baix: vots d'ERC a les municipals del 28M. Δ particip. = participació municipal 2023 menys 2019, en punts (– si la secció no existia el 2019). Dades agregades: no indiquen què ha fet cada votant. Font: Dades Obertes de Catalunya.</p>
    </>
  );
}

const TALL = '.tall{max-height:560px;overflow:auto}.tall thead th{position:sticky;top:0;z-index:1;background:var(--bg)}';

export function Geography() {
  const color = useColor();
  const [el, setEl] = useState<ElId>('M2023');
  const [sort, set] = useState<Sort>({ k: 'ERC', d: -1 });
  const cols = COLS.filter((f) => keys.some((k) => (SECTIONS[el][k]?.votes[f] ?? 0) > 0));
  const elKeys = keys.filter((k) => SECTIONS[el][k]);
  const rows = useMemo(() => elKeys.map((k) => {
    const s = SECTIONS[el][k];
    return { k, census: s.census, t: turnout(s), sh: Object.fromEntries(COLS.map((f) => [f, share(s, f)])) as Record<FamilyId, number>, pr: PRIORITY?.[k]?.priority ?? 99 };
  }), [el]);
  const sorted = sortRows(rows, (r, k) => (k === 'k' ? r.k : k === 'census' ? r.census : k === 't' ? r.t : k === 'pr' ? r.pr : r.sh[k as FamilyId] ?? 0), sort);
  const max = Object.fromEntries(COLS.map((f) => [f, Math.max(...rows.map((r) => r.sh[f]))])) as Record<FamilyId, number>;
  return (
    <>
      <style>{TALL}</style>
      <p className="eb">04 · ELECTORAL GEOGRAPHY</p>
      <MapBlock />
      <section className="block">
        <header><div><h2 className="sec">On és el vot d'ERC que no arriba a les municipals</h2>
          <p className="q">Per secció censal, el vot d'ERC a les generals del 23J i a les municipals de dos mesos abans, amb el pes del PP i de Guanyem. Ordena per qualsevol columna.</p></div></header>
        <Gap />
      </section>
      <section className="block">
        <header><div><h2 className="sec">Resultats per secció censal</h2>
          <p className="q">{elKeys.length} seccions, resultats oficials agregats. Ordena per qualsevol columna.</p></div>
          <div className="toggle" role="group" aria-label="Convocatòria">{EL.map((e) => <button key={e.id} aria-pressed={el === e.id} onClick={() => setEl(e.id)}>{e.label}</button>)}</div></header>
        <div className="scroll tall">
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
        <p className="src">Font: Dades Obertes de Catalunya (Generalitat), conjunts ntc4-rnwr i irrv-2mfc. % sobre vots vàlids. Secció = districte-secció. Badalona té 149 seccions des del 2023 (145 el 2019). {PRIORITY ? 'Prioritat: classificació interna de l’equip.' : ''}</p>
      </section>
    </>
  );
}
