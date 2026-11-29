import { useMemo, useState } from 'react';
import { SEAT_ORDER, FAMILIES, SEATS, MAJ, type FamilyId } from '../../data/families';
import type { Quotient } from '../../engine/dhondt';
import { useColor, useWidth, fmt, short } from '../format';

interface Props { seats: Record<string, number>; quotients: Quotient[]; compare?: { seats: Record<string, number>; label: string } }

/** Hemicicle SVG de 21 regidors: 3 fileres (5 + 7 + 9), ordenat d'esquerra a dreta. Si es mostra un ple de 17, sobren punts buits. */
export function Hemicycle({ seats, quotients, compare }: Props) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const color = useColor();
  const [hover, setHover] = useState<number | null>(null);
  const [mode, setMode] = useState<'now' | 'then'>('now');
  const S = mode === 'then' && compare ? compare.seats : seats;
  const W = Math.max(300, w), H = Math.round(W * 0.52), cx = W / 2, cy = H - 10, R = Math.min(W / 2 - 14, H - 24);
  const pts = useMemo(() => {
    const rows: [number, number][] = [[5, 0.52], [7, 0.74], [9, 0.96]], out: { a: number; x: number; y: number }[] = [];
    rows.forEach(([n, f]) => { for (let i = 0; i < n; i++) { const a = Math.PI - (Math.PI * (i + 0.5)) / n; out.push({ a, x: cx + R * f * Math.cos(a), y: cy - R * f * Math.sin(a) }); } });
    return out.sort((p, q) => q.a - p.a);
  }, [cx, cy, R]);
  // assigna cada punt a una candidatura i al seu quocient (1r regidor de la llista = divisor 1)
  const assign = useMemo(() => {
    const list: { f: string; n: number; q?: Quotient }[] = [];
    for (const f of SEAT_ORDER) { const k = S[f] ?? 0; for (let n = 1; n <= k; n++) list.push({ f, n, q: mode === 'now' ? quotients.find((q) => q.id === f && q.divisor === n) : undefined }); }
    return list;
  }, [S, quotients, mode]);
  const r = Math.max(7, R * 0.066);
  const h = hover != null ? assign[hover] : null;
  const total = Object.values(S).reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="fig" ref={ref} style={{ height: H }} role="img" aria-label={`Ple de ${SEATS} regidors: ${SEAT_ORDER.filter((f) => S[f]).map((f) => `${short(f)} ${S[f]}`).join(', ')}`}>
        <svg viewBox={`0 0 ${W} ${H}`} height={H} onMouseLeave={() => setHover(null)}>
          <line x1={cx} x2={cx} y1={cy - R * 0.36} y2={cy - R * 1.06} stroke="var(--gold)" strokeWidth={1.5} strokeDasharray="3 4" />
          <text x={cx} y={cy - R * 1.06 - 6} textAnchor="middle" fontSize={12} style={{ fill: 'var(--gold)', fontWeight: 600 }}>{MAJ}</text>
          {pts.map((p, i) => (
            <circle key={i} className={`seat${hover === i ? ' on' : ''}`} cx={p.x} cy={p.y} r={r}
              fill={assign[i] ? color(assign[i].f) : 'var(--line)'}
              onMouseEnter={() => setHover(i)} onClick={() => setHover(hover === i ? null : i)}
              tabIndex={0} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              aria-label={assign[i] ? `Regidor ${assign[i].n} de ${short(assign[i].f)}` : 'Escó sense assignar'} />
          ))}
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize={13} style={{ fill: 'var(--mute)' }}>{total} regidors</text>
        </svg>
        {h && hover != null && (
          <div className="tip" style={{ left: pts[hover].x, top: pts[hover].y - r }}>
            <b>{FAMILIES[h.f as FamilyId]?.name ?? h.f}</b> · regidor {h.n} de {S[h.f]}
            {h.q ? <><br />Quocient {fmt(h.q.value)} vots (vots ÷ {h.q.divisor})<br />Escó núm. {h.q.rank} del repartiment</> : <><br />{compare?.label}</>}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
        <div className="legend">
          {SEAT_ORDER.filter((f) => S[f]).map((f) => (
            <span key={f}><i style={{ background: color(f) }} />{short(f)} <b>{S[f]}</b>{mode === 'now' && compare ? <DeltaSmall d={(S[f] ?? 0) - (compare.seats[f] ?? 0)} /> : null}</span>
          ))}
        </div>
        {compare && (
          <div className="toggle noprint" role="group" aria-label="Ple que es mostra">
            <button aria-pressed={mode === 'now'} onClick={() => setMode('now')}>Estimació</button>
            <button aria-pressed={mode === 'then'} onClick={() => setMode('then')}>{compare.label}</button>
          </div>
        )}
      </div>
    </div>
  );
}
function DeltaSmall({ d }: { d: number }) {
  if (!d) return null;
  return <span className={d > 0 ? 'pos' : 'neg'} style={{ fontSize: 12, marginLeft: 3 }}>{d > 0 ? `+${d}` : `−${-d}`}</span>;
}
