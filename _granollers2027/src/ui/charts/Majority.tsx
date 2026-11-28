import { useColor, useWidth, range } from '../format';

export interface MajRow { label: string; sub: string; central: number; fork?: [number, number]; strong?: boolean }

/** Majority Line: escons del PSC en una escala comuna, amb el llindar dels 13 sempre visible. */
export function MajorityLine({ rows, min = 7, max = 16 }: { rows: MajRow[]; min?: number; max?: number }) {
  const color = useColor();
  const X = (n: number) => `${((n - min) / (max - min)) * 100}%`;
  return (
    <div className="maj">
      <div style={{ position: 'relative', marginLeft: 'var(--lab)' }} className="majaxis">
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
          <span key={n} className={`xs mute${n % 2 && n !== 13 ? ' odd' : ''}`} style={{ position: 'absolute', left: X(n), transform: 'translateX(-50%)', fontWeight: n === 13 ? 700 : 400, color: n === 13 ? 'var(--gold)' : undefined }}>{n}</span>
        ))}
      </div>
      {rows.map((r) => (
        <div className="majrow" key={r.label}>
          <div className="majlab"><b style={{ fontWeight: r.strong ? 700 : 500 }}>{r.label}</b><span className="xs mute">{r.sub}</span></div>
          <div className="majtrack">
            <i className="majline" style={{ left: X(12.5) }} />
            {r.fork && <i className="majfork" style={{ left: X(r.fork[0] - 0.4), width: `calc(${X(r.fork[1] + 0.4)} - ${X(r.fork[0] - 0.4)})`, background: color('PSC') }} />}
            <i className="majdot" style={{ left: X(r.central), background: r.strong ? color('PSC') : 'var(--surface)', borderColor: color('PSC') }} />
          </div>
          <div className="majval num"><b>{r.central}</b>{r.fork ? <span className="xs mute"> · {range(r.fork[0], r.fork[1])}</span> : null}</div>
        </div>
      ))}
      <p className="xs mute" style={{ marginTop: 8 }}>Línia daurada: majoria absoluta (13 de 25). Punt: estimació central. Franja: forquilla del 80% dels escenaris simulats.</p>
      <style>{`
        .maj{--lab:clamp(104px,22%,220px)} .majaxis{height:18px;margin-right:72px} @media(max-width:600px){.majaxis .odd{display:none}.majrow{grid-template-columns:var(--lab) minmax(0,1fr) 64px}.majaxis{margin-right:64px}}
        .majrow{display:grid;grid-template-columns:var(--lab) minmax(0,1fr) 72px;align-items:center;min-height:44px;border-bottom:1px solid var(--line2)}
        .majlab{display:flex;flex-direction:column;line-height:1.25;font-size:14px;padding-right:12px}
        .majtrack{position:relative;height:28px;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),var(--line2) calc(10% - 1px),var(--line2) 10%)}
        .majline{position:absolute;top:-8px;bottom:-8px;border-left:2px solid var(--gold)}
        .majfork{position:absolute;top:7px;height:14px;border-radius:7px;opacity:.22}
        .majdot{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2.5px solid;transition:left .5s ease}
        .majval{text-align:right;font-size:15px}
        @media(prefers-reduced-motion:reduce){.majdot{transition:none}}
      `}</style>
    </div>
  );
}

/** Distribució dels regidors del PSC en les simulacions. Freqüència, no probabilitat validada. */
export function Distribution({ hist, n }: { hist: Record<number, number>; n: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const color = useColor();
  const keys = Object.keys(hist).map(Number);
  const lo = Math.min(9, ...keys), hi = Math.max(15, ...keys);
  const xs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const W = Math.max(280, w), H = 222, pb = 28, pt = 40, bw = (W / xs.length) * 0.72, mx = Math.max(...xs.map((x) => hist[x] ?? 0), 1);
  const X = (i: number) => (W / xs.length) * (i + 0.5);
  const Y = (v: number) => pt + (H - pt - pb) * (1 - v / mx);
  const i13 = xs.indexOf(13);
  return (
    <div className="fig" ref={ref} style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label="Distribució dels regidors del PSC en els escenaris simulats">
        {xs.map((x, i) => {
          const v = hist[x] ?? 0, p = (100 * v) / n;
          return (
            <g key={x}>
              <rect x={X(i) - bw / 2} y={Y(v)} width={bw} height={H - pb - Y(v)} fill={color('PSC')} opacity={x >= 13 ? 1 : 0.32} style={{ transition: 'all .45s ease' }} />
              <text x={X(i)} y={H - 8} textAnchor="middle" fontSize={13} style={{ fontWeight: x === 13 ? 700 : 400 }}>{x}</text>
              {v > 0 && <text x={X(i)} y={Y(v) - 6} textAnchor="middle" fontSize={12} className="num">{p < 1 ? '<1' : Math.round(p)}%</text>}
            </g>
          );
        })}
        {i13 >= 0 && <line x1={X(i13) - W / xs.length / 2} x2={X(i13) - W / xs.length / 2} y1={6} y2={H - pb + 4} stroke="var(--gold)" strokeWidth={2} />}
        {i13 >= 0 && <text x={X(i13) - W / xs.length / 2 + 6} y={14} fontSize={12} style={{ fill: 'var(--gold)', fontWeight: 600 }}>majoria →</text>}
      </svg>
    </div>
  );
}
