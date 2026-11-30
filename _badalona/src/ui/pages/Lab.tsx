import { useMemo } from 'react';
import { useComputed } from '../../state/compute';
import { useStore, actions } from '../../state/store';
import { project, DEFAULT_PARAMS, PRESETS, MODEL_VERSION, type ModelParams, type GeneralInput, type Hypotheses } from '../../engine/model';
import { DEFAULT_SIM } from '../../engine/simulate';
import { FAMILIES, FOCUS, GOV, SEATS, MAJ, type FamilyId } from '../../data/families';
import { useColor, fmt, pct, pts, short, useWidth } from '../format';

function QuotientMatrix() {
  const c = useComputed();
  const color = useColor();
  const dh = c.proj.dh;
  const parties = dh.eligible.slice().sort((a, b) => (c.proj.seats[b] ?? 0) - (c.proj.seats[a] ?? 0) || (c.proj.shares[b as FamilyId] ?? 0) - (c.proj.shares[a as FamilyId] ?? 0));
  const maxDiv = Math.min(15, Math.max(...parties.map((p) => (c.proj.seats[p] ?? 0) + 2)));
  const last = dh.lastElected, first = dh.firstOut;
  const votes = (p: string) => ((c.proj.shares[p as FamilyId] ?? 0) / 100) * c.proj.municipalValid;
  const all = Object.keys(c.proj.shares).filter((f) => f !== 'LOC') as FamilyId[];
  return (
    <>
      <div className="scroll">
        <table className="tbl qm" style={{ minWidth: 640 }}>
          <thead><tr><th>Candidatura</th>{Array.from({ length: maxDiv }, (_, i) => <th key={i}>÷{i + 1}</th>)}</tr></thead>
          <tbody>{parties.map((p) => (
            <tr key={p}><td><span className="dot" style={{ background: color(p) }} />{short(p)} <b>{c.proj.seats[p]}</b></td>
              {Array.from({ length: maxDiv }, (_, i) => {
                const q = votes(p) / (i + 1), el = i < (c.proj.seats[p] ?? 0);
                const isLast = last?.id === p && last.divisor === i + 1, isFirst = first?.id === p && first.divisor === i + 1;
                return <td key={i} title={`${short(p)} ÷ ${i + 1} = ${fmt(q)}`} style={{ background: el ? color(p) : undefined, color: el ? '#fff' : undefined, fontSize: 12, outline: isLast ? '2px solid var(--gold)' : isFirst ? '2px dashed var(--gold)' : undefined, outlineOffset: -2, opacity: el ? 1 : 0.75 }}>{fmt(q)}</td>;
              })}</tr>
          ))}</tbody>
        </table>
      </div>
      <style>{`.qm td,.qm th{text-align:center!important;padding:6px 4px!important}.qm td:first-child,.qm th:first-child{text-align:left!important}`}</style>
      <div className="row" style={{ marginTop: 16 }}>
        <div className="s6">
          <h3>La frontera</h3>
          <table className="tbl" style={{ marginTop: 6 }}><tbody>
            {dh.quotients.slice(SEATS - 4, SEATS + 3).map((q) => (
              <tr key={q.rank} className={q.rank === SEATS ? 'hl' : ''} style={{ opacity: q.elected ? 1 : 0.65, borderTop: q.rank === SEATS + 1 ? '2px solid var(--gold)' : undefined }}>
                <td>{q.elected ? `Escó ${q.rank}` : 'Fora'}</td><td style={{ textAlign: 'left' }}><span className="dot" style={{ background: color(q.id) }} />{short(q.id)} ÷ {q.divisor}</td><td>{fmt(q.value)} vots</td>
              </tr>
            ))}
          </tbody></table>
          {last && first && <p className="small" style={{ marginTop: 10 }}>L'escó {SEATS} és de <b>{short(last.id)}</b> ({fmt(last.value)} vots per regidor). El primer quocient que queda fora és de <b>{short(first.id)}</b>: li falten uns <b>{fmt(last.value * first.divisor - votes(first.id) + 1)} vots</b> nous per entrar.</p>}
        </div>
        <div className="s6">
          <h3>La barrera del 5%</h3>
          <div style={{ marginTop: 8 }}>
            {all.sort((a, b) => (c.proj.shares[b] ?? 0) - (c.proj.shares[a] ?? 0)).map((f) => {
              const v = c.proj.shares[f] ?? 0, w = Math.min(100, (v / 45) * 100);
              return <div key={f} style={{ display: 'grid', gridTemplateColumns: '64px minmax(0,1fr) 56px', gap: 8, alignItems: 'center', fontSize: 13, padding: '3px 0' }}>
                <span>{short(f)}</span>
                <span style={{ position: 'relative', height: 12, background: 'var(--line2)' }}><i style={{ position: 'absolute', inset: 0, width: `${w}%`, background: color(f), opacity: v >= 5 ? 1 : 0.4 }} /><i style={{ position: 'absolute', top: -3, bottom: -3, left: `${(5 / 45) * 100}%`, borderLeft: '2px solid var(--ink)' }} /></span>
                <span className="num" style={{ textAlign: 'right' }}>{pct(v)}</span></div>;
            })}
            <p className="xs mute" style={{ marginTop: 6 }}>Línia: 5% dels vots vàlids ({fmt(dh.threshold)} vots), blanc inclòs. Per sota, una candidatura no entra al repartiment.</p>
          </div>
        </div>
      </div>
    </>
  );
}

function Waterfall() {
  const c = useComputed();
  const color = useColor();
  const [ref, w] = useWidth<HTMLDivElement>();
  const steps = c.proj.steps, W = Math.max(300, w), H = 220, L = 10, B = 46, T = 20;
  const lo = Math.max(0, Math.min(...steps.map((s) => s.v)) - 3), hi = Math.max(...steps.map((s) => s.v), 10) + 2;
  const Y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B), bw = (W - L) / steps.length;
  return (
    <div className="fig" ref={ref} style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label="Com es construeix el percentatge d'ERC">
        {steps.map((s, i) => {
          const prev = i ? steps[i - 1].v : lo, x = L + i * bw + bw * 0.18, ww = bw * 0.64, top = i ? Math.max(prev, s.v) : s.v, bot = i ? Math.min(prev, s.v) : lo;
          const d = i ? s.v - prev : 0;
          return <g key={s.label}>
            <rect x={x} y={Y(top)} width={ww} height={Math.max(2, Y(bot) - Y(top))} fill={i === 0 ? 'var(--ink2)' : d >= 0 ? color(FOCUS) : 'var(--mute)'} opacity={i === 0 ? 0.35 : 1} />
            <text x={x + ww / 2} y={Y(top) - 6} textAnchor="middle" fontSize={12} className="num" style={{ fontWeight: 600 }}>{i ? `${d >= 0 ? '+' : '−'}${pts(Math.abs(d))}` : pct(s.v)}</text>
            <text x={x + ww / 2} y={H - 26} textAnchor="middle" fontSize={11}>{s.label.split(' (')[0].slice(0, 22)}</text>
            <text x={x + ww / 2} y={H - 11} textAnchor="middle" fontSize={11} style={{ fill: 'var(--mute)' }} className="num">→ {pct(s.v)}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}

function Sensitivity() {
  const c = useComputed();
  const params = useStore((s) => s.params);
  const color = useColor();
  const xs = [0, -5, -10, -15], ys = [6, 4, 2, 0, -2, -4];
  const base = c.input, cur = c.proj.generalShares[FOCUS] ?? 0;
  const grid = useMemo(() => {
    const scaled = (d: number): GeneralInput => {
      const cand = base.candidates.reduce((a, x) => a + x.votes, 0), V = cand + base.blank;
      const fv = base.candidates.filter((x) => x.family === FOCUS).reduce((a, x) => a + x.votes, 0);
      const target = Math.max(0, ((cur + d) / 100) * V), kOthers = (cand - target) / Math.max(1, cand - fv), kF = fv ? target / fv : 0;
      return { ...base, candidates: base.candidates.map((x) => ({ ...x, votes: x.family === FOCUS ? x.votes * kF : x.votes * kOthers })) };
    };
    return ys.map((d) => xs.map((o) => { const p: ModelParams = { ...params, hypotheses: { ...params.hypotheses, ppEffect: o } }; const r = project(scaled(d), p); return { seats: r.seats[FOCUS] ?? 0, pp: r.seats[GOV] ?? 0, first: (r.seats[GOV] ?? 0) < MAJ }; }));
  }, [base, params, cur]);
  return (
    <div className="scroll">
      <table className="tbl" style={{ minWidth: 520 }}>
        <thead><tr><th>ERC a les generals</th>{xs.map((x) => <th key={x} style={{ textAlign: 'center' }}>Albiol {x > 0 ? '+' : x < 0 ? '−' : '±'}{Math.abs(x)}</th>)}</tr></thead>
        <tbody>{ys.map((d, i) => (
          <tr key={d}><td>{pct(cur + d)} <span className="mute xs">({d > 0 ? '+' : d < 0 ? '−' : '±'}{Math.abs(d)})</span></td>
            {grid[i].map((g, j) => {
              const isCur = d === 0 && xs[j] === Math.round(params.hypotheses.ppEffect);
              return <td key={j} title={`ERC ${g.seats} · PP ${g.pp}${g.first ? ' (sense majoria absoluta)' : ' (majoria absoluta)'}`} style={{ textAlign: 'center', background: g.first ? color(FOCUS) : 'color-mix(in srgb,' + color(FOCUS) + ' 14%,transparent)', color: g.first ? '#fff' : undefined, fontWeight: g.first ? 700 : 500, outline: isCur ? '2px solid var(--ink)' : undefined, outlineOffset: -2 }}>{g.seats}<span className="xs" style={{ display: 'block', opacity: 0.8, fontWeight: 400 }}>PP {g.pp}</span></td>;
            })}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

const HYP: { k: keyof Hypotheses; label: string; origin: string; step: number; unit: string }[] = [
  { k: 'candidateEffect', label: 'Efecte Montornès (punts a ERC, presos de PSC, Comuns i Guanyem)', origin: "Decisió de l'equip (29/11/2026): 0, sense efecte addicional al de 2023", step: 0.5, unit: 'p.' },
  { k: 'ppEffect', label: 'Efecte Albiol addicional (punts al PP; negatiu = desgast)', origin: "Decisió de l'equip (29/11/2026): igual que el 2023 (55,7%)", step: 1, unit: 'p.' },
  { k: 'pscReturn', label: 'Retorn al PSC (punts del PP al PSC)', origin: "Decisió de l'equip (30/11/2026): vot socialista que el 2023 va anar a Albiol", step: 0.5, unit: 'p.' },
  { k: 'gbeShare', label: 'Guanyem Badalona en Comú (% abans del relleu de Sabater i de les pèrdues cap a AC)', origin: 'Observat (2023: 6,11%, 5.499 vots)', step: 0.25, unit: '%' },
  { k: 'sabaterVotes', label: 'Relleu de Sabater: vots de Guanyem que passen a ERC', origin: "Decisió de l'equip (29/11/2026): uns 2.500 vots. Marcel Vivet substitueix Dolors Sabater", step: 100, unit: 'vots' },
  { k: 'acShare', label: 'Aliança Catalana (% de vàlids)', origin: 'Decisió de l\'equip (30/11/2026): 4%, absorbeix vot sense entrar al ple · Parlament 2024 a Badalona: 1,8%', step: 0.5, unit: '%' },
  { k: 'acWJUN', label: 'Pes AC · Junts', origin: 'Correlació per seccions amb AC 2024: +0,68 (n = 149)', step: 0.05, unit: '' },
  { k: 'acWERC', label: 'Pes AC · ERC', origin: 'Correlació per seccions: +0,61', step: 0.05, unit: '' },
  { k: 'acWGBE', label: 'Pes AC · Guanyem', origin: 'Correlació per seccions: +0,68 (espai d\'esquerres: pes menor)', step: 0.05, unit: '' },
  { k: 'acWPP', label: 'Pes AC · PP', origin: 'Correlació per seccions: −0,58 · pes de criteri (proximitat de discurs), 0,25 des del 30/11/2026', step: 0.05, unit: '' },
  { k: 'acWVOX', label: 'Pes AC · Vox', origin: 'Correlació per seccions: −0,41 (pes de criteri)', step: 0.05, unit: '' },
  { k: 'acWPSC', label: 'Pes AC · PSC', origin: 'Correlació per seccions: −0,54', step: 0.05, unit: '' },
  { k: 'acWCOM', label: 'Pes AC · Comuns', origin: 'Correlació per seccions: +0,43 (espai d\'esquerres: pes mínim)', step: 0.05, unit: '' },
  { k: 'podemInErc', label: 'Podemos dins la llista d’ERC al 29N (es trasllada als Comuns)', origin: 'Hipòtesi (Podemos 5,1% a Badalona a les europees 2024; 55% dins ERC)', step: 0.5, unit: 'p.' },
  { k: 'cupVotesInErc', label: 'Exvotants CUP dins ERC al 29N (no compten com a creixement)', origin: 'Hipòtesi (60% dels 1.394 vots del 23J)', step: 50, unit: 'vots' },
  { k: 'localLists', label: 'Llistes locals sense regidors', origin: 'Observat (2023: Valents, Badalona Suma i FNC, 1,32%)', step: 0.1, unit: '%' },
  { k: 'turnoutRatio', label: 'Votants municipals / votants generals', origin: 'Observat (0,82 · 0,85 · 0,92)', step: 0.01, unit: '' },
];

function Controls() {
  const params = useStore((s) => s.params), sim = useStore((s) => s.sim);
  const setFam = (f: keyof ModelParams['families'], k: 'beta' | 'ratio' | 'runs', v: number | boolean) => actions.setParams({ ...params, families: { ...params.families, [f]: { ...params.families[f], [k]: v } } });
  const setH = (k: keyof Hypotheses, v: number) => actions.setParams({ ...params, hypotheses: { ...params.hypotheses, [k]: v } });
  const mod = (a: unknown, b: unknown) => (a !== b ? <span className="mod">modificat</span> : null);
  return (
    <div className="row">
      <div className="s6">
        <h3>Coeficients per espai</h3>
        <p className="xs mute" style={{ margin: '4px 0 8px' }}>β: part del canvi a les generals que passa a les municipals. Ràtio: per a espais sense llista municipal el 2023 (CUP: 0, el seu espai municipal és Guanyem). Guanyem i Aliança es fixen amb un percentatge.</p>
        <div className="paramrow xs mute"><span>Espai</span><span style={{ textAlign: 'right' }}>β</span><span style={{ textAlign: 'right' }}>Ràtio</span><span style={{ textAlign: 'center' }}>Es presenta</span></div>
        {(Object.keys(params.families) as (keyof ModelParams['families'])[]).map((f) => (
          <div className="paramrow" key={f}>
            <span>{FAMILIES[f].short} {mod(params.families[f].beta, DEFAULT_PARAMS.families[f].beta) ?? mod(params.families[f].ratio, DEFAULT_PARAMS.families[f].ratio) ?? mod(params.families[f].runs, DEFAULT_PARAMS.families[f].runs)}</span>
            <input type="number" step={0.05} value={params.families[f].beta} onChange={(e) => setFam(f, 'beta', +e.target.value)} aria-label={`β ${f}`} />
            <input type="number" step={0.05} value={params.families[f].ratio} onChange={(e) => setFam(f, 'ratio', +e.target.value)} aria-label={`Ràtio ${f}`} />
            <input type="checkbox" checked={params.families[f].runs} onChange={(e) => setFam(f, 'runs', e.target.checked)} aria-label={`${f} es presenta`} style={{ width: 20, height: 20, justifySelf: 'center' }} />
          </div>
        ))}
      </div>
      <div className="s6">
        <h3>Hipòtesis</h3>
        <p className="xs mute" style={{ margin: '4px 0 8px' }}>Hipòtesis fixades amb l'equip (29/11/2026). No surten de les dades oficials.</p>
        {HYP.map((h) => (
          <div key={h.k} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 110px', gap: 10, alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--line2)' }}>
            <span style={{ fontSize: 14 }}>{h.label} {mod(params.hypotheses[h.k], DEFAULT_PARAMS.hypotheses[h.k])}<br /><span className="xs mute">{h.origin} · per defecte {String(DEFAULT_PARAMS.hypotheses[h.k]).replace('.', ',')} {h.unit}</span></span>
            <input className="in num" style={{ textAlign: 'right', minHeight: 36 }} type="number" step={h.step} value={params.hypotheses[h.k]} onChange={(e) => setH(h.k, +e.target.value)} aria-label={h.label} />
          </div>
        ))}
        <h3 style={{ marginTop: 18 }}>Simulació</h3>
        <div className="grid4" style={{ marginTop: 8 }}>
          <div className="field"><label>Llavor</label><input type="number" value={sim.seed} onChange={(e) => actions.setSim({ ...sim, seed: Math.round(+e.target.value) || 1 })} /></div>
          <div className="field"><label>Simulacions</label><select className="in" value={sim.n} onChange={(e) => actions.setSim({ ...sim, n: +e.target.value })}>{[500, 1000, 2000, 5000].map((n) => <option key={n} value={n}>{fmt(n)}</option>)}</select></div>
          <div className="field"><label>σ ERC (punts)</label><input type="number" step={0.5} value={sim.sigmaFocus} onChange={(e) => actions.setSim({ ...sim, sigmaFocus: Math.max(0, +e.target.value) })} /></div>
          <div className="field"><label>σ PP (punts)</label><input type="number" step={0.5} value={sim.sigmaGov} onChange={(e) => actions.setSim({ ...sim, sigmaGov: Math.max(0, +e.target.value) })} /></div>
        </div>
        <h3 style={{ marginTop: 18 }}>Escenaris guardats</h3>
        <div className="btns" style={{ marginTop: 8 }}>{PRESETS.map((p) => {
          const on = JSON.stringify(params) === JSON.stringify(p.params);
          return <button key={p.id} className={on ? 'btn' : 'btn ghost'} aria-pressed={on} title={p.note} onClick={() => actions.setParams(structuredClone(p.params))}>{p.label}</button>;
        })}</div>
        <p className="xs mute" style={{ marginTop: 6 }}>{PRESETS.map((p) => `${p.label}: ${p.note}`).join(' ')}</p>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => actions.resetParams()} disabled={JSON.stringify(params) === JSON.stringify(DEFAULT_PARAMS) && JSON.stringify(sim) === JSON.stringify(DEFAULT_SIM)}>Restablir el model v{MODEL_VERSION}</button>
      </div>
    </div>
  );
}

export function Lab() {
  return (
    <>
      <p className="eb">03 · SCENARIO LAB</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><div><h2 className="sec">Com es reparteixen els {SEATS} regidors</h2>
          <p className="q">Cada candidatura que supera el 5% divideix els seus vots per 1, 2, 3… Els {SEATS} quocients més alts obtenen regidor (D'Hondt). Cel·la plena: escó obtingut. Marc daurat: l'últim escó assignat; discontinu: el primer que queda fora.</p></div></header>
        <QuotientMatrix />
      </section>
      <div className="row">
        <section className="block s6">
          <header><div><h2 className="sec">D'on surt el % d'ERC</h2><p className="q">Efecte acumulat de cada pas del model sobre el vot d'ERC, des de les municipals de 2023.</p></div></header>
          <Waterfall />
        </section>
        <section className="block s6">
          <header><div><h2 className="sec">Sensibilitat: ERC i la majoria d'Albiol</h2><p className="q">Regidors d'ERC (gran) i del PP (petit), estimació central, segons el vot d'ERC a les generals i el desgast d'Albiol (punts que perd el PP respecte de 2023). Cel·la plena: el PP no té majoria absoluta ({MAJ}). Marc: escenari actual.</p></div></header>
          <Sensitivity />
          <p className="src">Es varia el vot general d'ERC i la resta es reescala proporcionalment. Cada cel·la és una projecció del model, sense simulació.</p>
        </section>
      </div>
      <section className="block">
        <header><div><h2 className="sec">Controls del model</h2><p className="q">Els canvis s'apliquen a tot el producte i queden marcats com a modificats. Els valors de referència són els del model exploratori v{MODEL_VERSION}.</p></div></header>
        <Controls />
      </section>
    </>
  );
}
