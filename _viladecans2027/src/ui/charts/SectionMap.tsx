import { useMemo, useState } from 'react';
import geo from '../../data/geo-seccions.json';
import geo26 from '../../data/geo-seccions-2026.json';

type Ring = number[][];
type Feature = { s: string; g: { type: 'MultiPolygon'; coordinates: Ring[][] } };

/** Prepara una capa de seccions: projecció, vista del nucli urbà i traçats SVG. */
function prep(features: Feature[]) {
  // Projecció equirectangular corregida per la latitud: a escala municipal és fidel.
  const all = features.flatMap((f) => f.g.coordinates.flat(2));
  const lon0 = Math.min(...all.map((p) => p[0])), lon1 = Math.max(...all.map((p) => p[0]));
  const lat0 = Math.min(...all.map((p) => p[1])), lat1 = Math.max(...all.map((p) => p[1]));
  const k = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const W = 640, H = Math.round((W * (lat1 - lat0)) / ((lon1 - lon0) * k));
  const X = (p: number[]) => ((p[0] - lon0) / (lon1 - lon0)) * W, Y = (p: number[]) => ((lat1 - p[1]) / (lat1 - lat0)) * H;
  // Vista del nucli urbà: caixa de les seccions habitades, sense les 6 més extenses (agrícoles i del litoral).
  const boxes = features.filter((f) => !f.s.endsWith('000')).map((f) => {
    const pts = f.g.coordinates.flat(2); const xs = pts.map(X), ys = pts.map(Y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }).sort((a, b) => (a.x1 - a.x0) * (a.y1 - a.y0) - (b.x1 - b.x0) * (b.y1 - b.y0)).slice(0, -6);
  const CORE = (() => { const x0 = Math.min(...boxes.map((b) => b.x0)), x1 = Math.max(...boxes.map((b) => b.x1)), y0 = Math.min(...boxes.map((b) => b.y0)), y1 = Math.max(...boxes.map((b) => b.y1)); const m = 0.04 * Math.max(x1 - x0, y1 - y0); return `${x0 - m} ${y0 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}`; })();
  const px = (p: number[]) => `${X(p).toFixed(1)},${Y(p).toFixed(1)}`;
  // Les zones sense electors (secció 000) es dibuixen a sota.
  const PATHS = [...features].sort((a, b) => Number(b.s.endsWith('000')) - Number(a.s.endsWith('000'))).map((f) => ({ s: f.s, d: f.g.coordinates.map((poly) => poly.map((ring) => 'M' + ring.map(px).join('L') + 'Z').join('')).join('') }));
  return { W, H, CORE, PATHS };
}
/** Capes: seccionat INE de 2024 (eleccions 2019–2024) i de 2026 (generals del 29N). */
const LAYERS = { 2024: prep((geo as unknown as { features: Feature[] }).features), 2026: prep((geo26 as unknown as { features: Feature[] }).features) };
export type MapYear = keyof typeof LAYERS;

export interface MapValue { v: number | null; label: string; detail?: string; c?: string }
export interface MapCategory { label: string; color: string }

/** Mapa de coropletes seqüencial: un sol to (el color rebut), de clar a fosc, en 5 classes per quintils.
 *  Amb `categories`, cada secció es pinta amb el color propi del seu valor (`c`) i la llegenda és de categories. */
export function SectionMap({ values, color, legend, reverse = false, year = 2024, categories }: { values: Record<string, MapValue>; color: string; legend: string; reverse?: boolean; year?: MapYear; categories?: MapCategory[] }) {
  const { W, H, CORE, PATHS } = LAYERS[year];
  const [hover, setHover] = useState<string | null>(null);
  const [core, setCore] = useState(true);
  const mix = (o: number) => `color-mix(in srgb, ${color} ${Math.round(o * 100)}%, var(--bg))`;
  const { breaks, discrete } = useMemo(() => {
    const vs = Object.values(values).map((x) => x.v).filter((v): v is number => v != null).sort((a, b) => a - b);
    const uniq = [...new Set(vs)];
    if (uniq.length <= 5) return { breaks: uniq.slice(1), discrete: uniq };
    return { breaks: [0.2, 0.4, 0.6, 0.8].map((q) => vs[Math.min(vs.length - 1, Math.floor(q * vs.length))]), discrete: null };
  }, [values]);
  const n = breaks.length + 1;
  const op = n === 5 ? [0.14, 0.32, 0.5, 0.72, 0.95] : [0.18, 0.45, 0.7, 0.95].slice(4 - n);
  const cls = (v: number) => { const c = breaks.filter((b) => v >= b).length; return reverse ? n - 1 - c : c; };
  const h = hover ? values[hover] : null;
  const vs = Object.values(values).map((x) => x.v).filter((v): v is number => v != null);
  const fmtB = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toLocaleString('ca') : n.toFixed(1).replace('.', ','));
  const edges = [Math.min(...vs), ...breaks, Math.max(...vs)];
  return (
    <div className="smap">
      <div style={{ position: 'relative' }}>
        <svg viewBox={core ? CORE : `-4 -4 ${W + 8} ${H + 8}`} role="img" aria-label={`Mapa per secció censal: ${legend}`} style={{ width: '100%', height: 'auto', maxHeight: 620, display: 'block', margin: '0 auto' }} onMouseLeave={() => setHover(null)}>
          <defs><pattern id="nohab" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--bg)" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--line)" strokeWidth="1.5" /></pattern></defs>
          {PATHS.map((p) => {
            const x = values[p.s];
            const fill = categories ? (x?.c ?? 'url(#nohab)') : x && x.v != null ? mix(op[cls(x.v)]) : 'url(#nohab)';
            return <path key={p.s} d={p.d} fill={fill} stroke="var(--bg)" strokeWidth={core ? 0.6 : 1.2} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
              onMouseEnter={() => setHover(p.s)} onFocus={() => setHover(p.s)} tabIndex={x ? 0 : -1} style={{ outline: 'none', cursor: x ? 'pointer' : 'default' }} />;
          })}
          {hover && PATHS.some((p) => p.s === hover) && <path d={PATHS.find((p) => p.s === hover)!.d} fill="none" stroke="var(--ink)" strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />}
        </svg>
        <button className="btn smap-zoom" onClick={() => setCore(!core)}>{core ? 'Veure tot el terme' : 'Ampliar el nucli urbà'}</button>
        <div className="smap-tip" aria-live="polite">
          {hover ? (h ? <><b>Secció {hover}</b><span>{h.label}</span>{h.detail && <small>{h.detail}</small>}</> : <><b>{hover.endsWith('000') ? 'Zona sense electors' : `Secció ${hover}`}</b><small>Sense resultats electorals</small></>)
            : <small>Passa per sobre d'una secció per veure'n el detall.</small>}
        </div>
      </div>
      <div className="smap-leg" aria-hidden="true">
        <span className="xs mute">{legend}</span>
        <div>{categories ? categories.map((c) => <span key={c.label}><i style={{ background: c.color }} />{c.label}</span>) : op.map((_, i) => { const j = reverse ? n - 1 - i : i; return <span key={i}><i style={{ background: mix(op[j]) }} />{discrete ? discrete[i] : `${fmtB(edges[i])}–${fmtB(edges[i + 1])}`}</span>; })}
          <span><i style={{ background: 'repeating-linear-gradient(45deg, var(--bg) 0 3px, var(--line) 3px 4.5px)', border: '1px solid var(--line)' }} />sense electors</span></div>
      </div>
    </div>
  );
}
