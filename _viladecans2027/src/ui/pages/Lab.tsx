import { useMemo } from 'react';
import { useComputed } from '../../state/compute';
import { useStore, actions } from '../../state/store';
import { project, DEFAULT_PARAMS, teamPreset, type ModelParams, type GeneralInput, type Hypotheses } from '../../engine/model';
import { DEFAULT_SIM } from '../../engine/simulate';
import { FAMILIES, type FamilyId } from '../../data/families';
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
            {dh.quotients.slice(21, 28).map((q) => (
              <tr key={q.rank} className={q.rank === 25 ? 'hl' : ''} style={{ opacity: q.elected ? 1 : 0.65, borderTop: q.rank === 26 ? '2px solid var(--gold)' : undefined }}>
                <td>{q.elected ? `Escó ${q.rank}` : 'Fora'}</td><td style={{ textAlign: 'left' }}><span className="dot" style={{ background: color(q.id) }} />{short(q.id)} ÷ {q.divisor}</td><td>{fmt(q.value)} vots</td>
              </tr>
            ))}
          </tbody></table>
          {last && first && <p className="small" style={{ marginTop: 10 }}>L'escó 25 és de <b>{short(last.id)}</b> ({fmt(last.value)} vots per regidor). El primer quocient que queda fora és de <b>{short(first.id)}</b>: li falten uns <b>{fmt(last.value * first.divisor - votes(first.id) + 1)} vots</b> nous per entrar.</p>}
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
  const lo = Math.min(...steps.map((s) => s.psc)) - 3, hi = Math.max(...steps.map((s) => s.psc), 43) + 2;
  const Y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B), bw = (W - L) / steps.length;
  return (
    <div className="fig" ref={ref} style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label="Com es construeix el percentatge del PSC">
        {steps.map((s, i) => {
          const prev = i ? steps[i - 1].psc : lo, x = L + i * bw + bw * 0.18, ww = bw * 0.64, top = i ? Math.max(prev, s.psc) : s.psc, bot = i ? Math.min(prev, s.psc) : lo;
          const d = i ? s.psc - prev : 0;
          return <g key={s.label}>
            <rect x={x} y={Y(top)} width={ww} height={Math.max(2, Y(bot) - Y(top))} fill={i === 0 ? 'var(--ink2)' : d >= 0 ? color('PSC') : 'var(--mute)'} opacity={i === 0 ? 0.35 : 1} />
            <text x={x + ww / 2} y={Y(top) - 6} textAnchor="middle" fontSize={12} className="num" style={{ fontWeight: 600 }}>{i ? `${d >= 0 ? '+' : '−'}${pts(Math.abs(d))}` : pct(s.psc)}</text>
            <text x={x + ww / 2} y={H - 26} textAnchor="middle" fontSize={11}>{s.label.split(' (')[0].slice(0, 22)}</text>
            <text x={x + ww / 2} y={H - 11} textAnchor="middle" fontSize={11} style={{ fill: 'var(--mute)' }} className="num">→ {pct(s.psc)}</text>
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
  const xs = [0, 1, 2, 3, 4], ys = [6, 4, 2, 0, -2, -4, -6, -8];
  const base = c.input, cur = c.proj.generalShares.PSC ?? 0;
  const grid = useMemo(() => {
    const scaled = (d: number): GeneralInput => {
      const cand = base.candidates.reduce((a, x) => a + x.votes, 0), V = cand + base.blank;
      const psc = base.candidates.filter((x) => x.family === 'PSC').reduce((a, x) => a + x.votes, 0);
      const target = Math.max(0, ((cur + d) / 100) * V), kOthers = (cand - target) / Math.max(1, cand - psc), kP = psc ? target / psc : 0;
      return { ...base, candidates: base.candidates.map((x) => ({ ...x, votes: x.family === 'PSC' ? x.votes * kP : x.votes * kOthers })) };
    };
    return ys.map((d) => xs.map((o) => { const p: ModelParams = { ...params, hypotheses: { ...params.hypotheses, olgaEffect: o } }; return project(scaled(d), p).seats.PSC ?? 0; }));
  }, [base, params, cur]);
  return (
    <div className="scroll">
      <table className="tbl" style={{ minWidth: 520 }}>
        <thead><tr><th>PSC a les generals</th>{xs.map((x) => <th key={x} style={{ textAlign: 'center' }}>Efecte alcaldessa +{x}</th>)}</tr></thead>
        <tbody>{ys.map((d, i) => (
          <tr key={d}><td>{pct(cur + d)} <span className="mute xs">({d > 0 ? '+' : d < 0 ? '−' : '±'}{Math.abs(d)})</span></td>
            {grid[i].map((s, j) => {
              const isCur = d === 0 && xs[j] === Math.round(params.hypotheses.olgaEffect);
              return <td key={j} style={{ textAlign: 'center', background: s >= 13 ? color('PSC') : s === 12 ? 'color-mix(in srgb,' + color('PSC') + ' 35%,transparent)' : 'color-mix(in srgb,' + color('PSC') + ' 12%,transparent)', color: s >= 13 ? '#fff' : undefined, fontWeight: s >= 13 ? 700 : 500, outline: isCur ? '2px solid var(--ink)' : undefined, outlineOffset: -2 }}>{s}</td>;
            })}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

const HYP: { k: keyof Hypotheses; label: string; origin: string; step: number; unit: string }[] = [
  { k: 'olgaEffect', label: 'H4 · Efecte alcaldessa (punts al PSC, d’ERC, Junts i Comuns)', origin: "Hipòtesi de l'equip · pendent del GESOP", step: 0.5, unit: 'p.' },
  { k: 'comWithdrawal', label: 'H5 · Retirada de la cap de llista dels Comuns (punts que perden; la meitat al PSC)', origin: "Hipòtesi de l'equip · forquilla 1–2 punts", step: 0.5, unit: 'p.' },
  { k: 'ppGain', label: 'H6 · El PP consolida l’avenç del 29N (punts al PP, de tots)', origin: "Hipòtesi de l'equip", step: 0.5, unit: 'p.' },
  { k: 'ercWear', label: 'H2 · Fi del desgast del mandat anterior (punts d’ERC al PSC)', origin: "Hipòtesi de l'equip", step: 0.5, unit: 'p.' },
  { k: 'acLevel', label: 'H3 · Nivell d’Aliança Catalana (de Vox i PP; 0 = model)', origin: "Hipòtesi de l'equip · ref. PxC 2011: 5,6%", step: 0.5, unit: '%' },
  { k: 'localLists', label: 'Llistes locals sense equivalent general', origin: 'Observat (2023: 4,87%)', step: 0.1, unit: '%' },
  { k: 'turnout', label: 'Participació municipal suposada (central)', origin: "Equip de dades de TOC: 49–53% · model T1: 59,5%", step: 0.5, unit: '%' },
  { k: 'turnoutBand', label: 'Franja de participació a la simulació (± punts)', origin: 'Equip de dades de TOC (49–53%)', step: 0.5, unit: 'p.' },
  { k: 'turnoutEffect', label: 'Mobilització diferencial (punts de PSC per punt de participació per sota del 59,5%)', origin: 'Estimat: 12 municipis, 1995–2023 (p = 0,01; Baix Llobregat: 0,15)', step: 0.05, unit: 'p.' },
];

function Controls() {
  const params = useStore((s) => s.params), sim = useStore((s) => s.sim);
  const setFam = (f: keyof ModelParams['families'], k: 'beta' | 'ratio' | 'runs', v: number | boolean) => actions.setParams({ ...params, families: { ...params.families, [f]: { ...params.families[f], [k]: v } } });
  const setH = (k: keyof Hypotheses, v: number) => actions.setParams({ ...params, hypotheses: { ...params.hypotheses, [k]: v } });
  const mod = (a: unknown, b: unknown) => (a !== b ? <span className="mod">modificat</span> : null);
  const isTeam = JSON.stringify(params) === JSON.stringify(teamPreset());
  return (
    <div className="row">
      <div className="s6">
        <h3>Coeficients per espai</h3>
        <p className="xs mute" style={{ margin: '4px 0 8px' }}>β: part del canvi a les generals que arriba a les municipals (estimat amb 12 municipis; H1 de l'equip: PSC 0,44, com al Baix Llobregat). Ràtio: per a candidatures que no es van presentar el 2023.</p>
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
        <h3>Hipòtesis de context</h3>
        <p className="xs mute" style={{ margin: '4px 0 8px' }}>H1–H6: supòsits de l'equip, separats del model i desactivats per defecte (valor 0). Participació i mobilització diferencial: actives per defecte (franja de l'equip de dades i efecte estimat amb dades).</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '4px 0 10px' }}>
          <button className="btn" onClick={() => actions.teamPreset()} disabled={isTeam}>Activar les hipòtesis de l'equip (H1–H6)</button>
          <button className="btn" onClick={() => actions.resetParams()} disabled={JSON.stringify(params) === JSON.stringify(DEFAULT_PARAMS) && JSON.stringify(sim) === JSON.stringify(DEFAULT_SIM)}>Tornar al model v2.1</button>
        </div>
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
          <div className="field"><label>Escala d'errors</label><input type="number" step={0.1} value={sim.scale} onChange={(e) => actions.setSim({ ...sim, scale: Math.max(0, +e.target.value) })} /></div>
        </div>
      </div>
    </div>
  );
}

export function Lab() {
  return (
    <>
      <p className="eb">03 · SCENARIO LAB</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><div><h2 className="sec">Com es reparteixen els 25 regidors</h2>
          <p className="q">Cada candidatura que supera el 5% divideix els seus vots per 1, 2, 3… Els 25 quocients més alts obtenen regidor (D'Hondt). Cel·la plena: escó obtingut. Marc daurat: l'últim escó assignat; discontinu: el primer que queda fora.</p></div></header>
        <QuotientMatrix />
      </section>
      <div className="row">
        <section className="block s6">
          <header><div><h2 className="sec">D'on surt el % del PSC</h2><p className="q">Efecte acumulat de cada pas del model sobre el vot del PSC, des de les municipals de 2023.</p></div></header>
          <Waterfall />
        </section>
        <section className="block s6">
          <header><div><h2 className="sec">Sensibilitat: quan arriba la majoria?</h2><p className="q">Regidors del PSC (estimació central) segons el seu vot a les generals i l'efecte alcaldessa (H4). Marc: escenari actual.</p></div></header>
          <Sensitivity />
          <p className="src">Es varia el vot general del PSC i la resta es reescala proporcionalment. Cada cel·la és una projecció del model, sense simulació.</p>
        </section>
      </div>
      <section className="block">
        <header><div><h2 className="sec">Controls del model</h2><p className="q">Els canvis s'apliquen a tot el producte i queden marcats com a modificats. Els valors de referència són els del motor estadístic v2.1.</p></div></header>
        <Controls />
      </section>
    </>
  );
}
