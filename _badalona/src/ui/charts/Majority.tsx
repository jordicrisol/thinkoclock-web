import { useColor, useWidth, range } from '../format';
import { FOCUS, MAJ, SEATS } from '../../data/families';

export interface MajRow { label: string; sub: string; central: number; fork?: [number, number]; strong?: boolean; color?: string; share?: number }

/** Majority Line: regidors d'una candidatura o coalició en una escala comuna, amb el llindar de la majoria sempre visible. */
export function MajorityLine({ rows, min = 2, max = 16, maj = true }: { rows: MajRow[]; min?: number; max?: number; maj?: boolean }) {
  const color = useColor();
  const X = (n: number) => `${((Math.min(max, Math.max(min, n)) - min) / (max - min)) * 100}%`;
  return (
    <div className="maj">
      <div style={{ position: 'relative', marginLeft: 'var(--lab)' }} className="majaxis">
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
          <span key={n} className={`xs mute${(n - MAJ) % 2 ? ' odd' : ''}${max - min > 14 && (n - MAJ) % 4 ? ' q4' : ''}`} style={{ position: 'absolute', left: X(n), transform: 'translateX(-50%)', fontWeight: maj && n === MAJ ? 700 : 400, color: maj && n === MAJ ? 'var(--gold)' : undefined }}>{n}</span>
        ))}
      </div>
      {rows.map((r) => {
        const c = r.color ?? color(FOCUS);
        return (
          <div className="majrow" key={r.label}>
            <div className="majlab"><b style={{ fontWeight: r.strong ? 700 : 500 }}>{r.label}</b><span className="xs mute">{r.sub}</span></div>
            <div className="majtrack">
              {maj && <i className="majline" style={{ left: X(MAJ - 0.5) }} />}
              {r.fork && <i className="majfork" style={{ left: X(r.fork[0] - 0.4), width: `calc(${X(r.fork[1] + 0.4)} - ${X(r.fork[0] - 0.4)})`, background: c }} />}
              <i className="majdot" style={{ left: X(r.central), background: r.strong ? c : 'var(--surface)', borderColor: c }} />
            </div>
            <div className="majval num"><b>{r.central}</b>{r.fork ? <span className="xs mute"> · {range(r.fork[0], r.fork[1])}</span> : null}{r.share != null ? <span className="xs mute" style={{ display: 'block' }}>{Math.round(r.share)}% ≥ {MAJ}</span> : null}</div>
          </div>
        );
      })}
      <p className="xs mute" style={{ marginTop: 8 }}>{maj ? `Línia daurada: majoria absoluta (${MAJ} de ${SEATS}). ` : ''}Punt: estimació central. Franja: forquilla del 80% dels escenaris simulats.</p>
      <style>{`
        .maj{--lab:clamp(120px,30%,300px)} .majaxis{height:18px;margin-right:84px} @media(max-width:600px){.majaxis .odd,.majaxis .q4{display:none}.majlab .xs{display:none}.maj{--lab:clamp(110px,38%,180px)}.majrow{grid-template-columns:var(--lab) minmax(0,1fr) 72px}.majaxis{margin-right:72px}}
        .majrow{display:grid;grid-template-columns:var(--lab) minmax(0,1fr) 84px;align-items:center;min-height:48px;border-bottom:1px solid var(--line2)}
        .majlab{display:flex;flex-direction:column;line-height:1.25;font-size:14px;padding-right:12px}
        .majtrack{position:relative;height:28px;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),var(--line2) calc(10% - 1px),var(--line2) 10%)}
        .majline{position:absolute;top:-8px;bottom:-8px;border-left:2px solid var(--gold)}
        .majfork{position:absolute;top:7px;height:14px;border-radius:7px;opacity:.22}
        .majdot{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2.5px solid;transition:left .5s ease}
        .majval{text-align:right;font-size:15px;line-height:1.2}
        @media(prefers-reduced-motion:reduce){.majdot{transition:none}}
      `}</style>
    </div>
  );
}

/** Distribució dels regidors d'ERC en les simulacions. Freqüència, no probabilitat validada. `mark`: regidors de 2023. */
export function Distribution({ hist, n, mark }: { hist: Record<number, number>; n: number; mark: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const color = useColor();
  const keys = Object.keys(hist).map(Number);
  const lo = Math.max(0, Math.min(mark - 3, ...keys)), hi = Math.max(mark + 3, ...keys);
  const xs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const W = Math.max(280, w), H = 222, pb = 28, pt = 40, bw = (W / xs.length) * 0.72, mx = Math.max(...xs.map((x) => hist[x] ?? 0), 1);
  const X = (i: number) => (W / xs.length) * (i + 0.5);
  const Y = (v: number) => pt + (H - pt - pb) * (1 - v / mx);
  const im = xs.indexOf(mark);
  return (
    <div className="fig" ref={ref} style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label="Distribució dels regidors d'ERC en els escenaris simulats">
        {xs.map((x, i) => {
          const v = hist[x] ?? 0, p = (100 * v) / n;
          return (
            <g key={x}>
              <rect x={X(i) - bw / 2} y={Y(v)} width={bw} height={H - pb - Y(v)} fill={color(FOCUS)} opacity={x >= mark ? 1 : 0.32} style={{ transition: 'all .45s ease' }} />
              <text x={X(i)} y={H - 8} textAnchor="middle" fontSize={13} style={{ fontWeight: x === mark ? 700 : 400 }}>{x}</text>
              {v > 0 && <text x={X(i)} y={Y(v) - 6} textAnchor="middle" fontSize={12} className="num">{p < 1 ? '<1' : Math.round(p)}%</text>}
            </g>
          );
        })}
        {im >= 0 && <line x1={X(im) - W / xs.length / 2} x2={X(im) - W / xs.length / 2} y1={6} y2={H - pb + 4} stroke="var(--gold)" strokeWidth={2} />}
        {im >= 0 && <text x={X(im) - W / xs.length / 2 + 6} y={14} fontSize={12} style={{ fill: 'var(--gold)', fontWeight: 600 }}>{mark} o més (2023) →</text>}
      </svg>
    </div>
  );
}
