import { Fragment, useMemo, useState } from 'react';
import { SECTIONS_P2024 } from '../../data/elections';
import { FAMILIES, type FamilyId } from '../../data/families';
import { useColor, fmt, pct } from '../format';

// Dades internes opcionals (prioritat de l'equip): només existeixen en local, fora del repositori.
const PRIV = import.meta.glob('../../../private/sections-priority.json', { eager: true, import: 'default' }) as Record<string, Record<string, { priority: number }>>;
const PRIORITY = Object.values(PRIV)[0] ?? null;

type Key = 'cusec' | 'census' | 'turnout' | FamilyId | 'priority';
const COLS: FamilyId[] = ['PSC', 'PP', 'ERC', 'VOX', 'JUN', 'COM'];

export function Geography() {
  const color = useColor();
  const [sort, setSort] = useState<{ k: Key; d: 1 | -1 }>({ k: 'PSC', d: -1 });
  const rows = useMemo(() => SECTIONS_P2024.map((s) => {
    const valid = s.voters - s.null;
    const sh = Object.fromEntries(COLS.map((f) => [f, (100 * (s.votes[f] ?? 0)) / valid])) as Record<FamilyId, number>;
    return { ...s, turnout: (100 * s.voters) / s.census, sh, priority: PRIORITY?.[s.cusec]?.priority };
  }), []);
  const val = (r: (typeof rows)[number], k: Key): number | string => k === 'cusec' ? r.cusec : k === 'census' ? r.census : k === 'turnout' ? r.turnout : k === 'priority' ? (r.priority ?? 99) : r.sh[k as FamilyId];
  const sorted = [...rows].sort((a, b) => { const x = val(a, sort.k), y = val(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.d; });
  const max = Object.fromEntries(COLS.map((f) => [f, Math.max(...rows.map((r) => r.sh[f]))])) as Record<FamilyId, number>;
  const th = (k: Key, l: string) => <th><button onClick={() => setSort({ k, d: sort.k === k ? (-sort.d as 1 | -1) : -1 })} style={{ border: 0, background: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: 0 }}>{l}{sort.k === k ? (sort.d === -1 ? ' ↓' : ' ↑') : ''}</button></th>;
  return (
    <>
      <p className="eb">04 · ELECTORAL GEOGRAPHY</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><div><h2 className="sec">Resultats per secció censal · Parlament 2024</h2>
          <p className="q">47 seccions censals de Viladecans, resultats oficials agregats. Ordena per qualsevol columna. Les dades agregades per secció no permeten deduir comportaments individuals.</p></div></header>
        <div className="callout small" style={{ marginBottom: 16 }}>
          <b>Mapa pendent.</b> Per dibuixar el mapa calen les geometries oficials de les seccions censals (ICGC o INE) i comprovar que les delimitacions no han canviat entre convocatòries. Mentre no les tinguem, es mostra la taula. No s'ha inventat cap geometria.
        </div>
        <div className="scroll">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr>{th('cusec', 'Secció')}{th('census', 'Cens')}{th('turnout', 'Particip.')}{COLS.map((f) => <Fragment key={f}>{th(f, FAMILIES[f].short)}</Fragment>)}{PRIORITY && th('priority', 'Prioritat')}</tr></thead>
            <tbody>{sorted.map((r) => (
              <tr key={r.cusec}>
                <td className="num"><span className="mute">{r.cusec.slice(0, 5)}</span>{r.cusec.slice(5, 7)}-{r.cusec.slice(7)}</td>
                <td>{fmt(r.census)}</td><td>{pct(r.turnout)}</td>
                {COLS.map((f) => <td key={f} style={{ position: 'relative' }}><i style={{ position: 'absolute', left: 4, right: 4, bottom: 4, height: 3, background: color(f), opacity: 0.25, transformOrigin: 'left', transform: `scaleX(${r.sh[f] / max[f]})` }} />{pct(r.sh[f])}</td>)}
                {PRIORITY && <td>{r.priority ?? '–'}</td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="src">Font: Generalitat, resultats del Parlament 2024 per secció (full del projecte). % sobre vots vàlids. {PRIORITY ? 'Prioritat: classificació interna de l’equip.' : ''}</p>
      </section>
      <section className="block">
        <header><h2 className="sec">Dades pendents per completar aquest espai</h2></header>
        <ul className="prose" style={{ paddingLeft: 18 }}>
          <li>Geometries oficials de les seccions censals de Viladecans (ICGC o INE), amb la data de vigència.</li>
          <li>Resultats per secció de les municipals 2023 i les generals 2023 (Ministeri de l'Interior, fitxers per mesa).</li>
          <li>Resultats per secció de les generals del 29N, quan es publiquin.</li>
          <li>Taula de correspondència si alguna secció ha canviat de límits entre convocatòries.</li>
        </ul>
      </section>
    </>
  );
}
