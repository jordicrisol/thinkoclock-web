import { useRef, useState } from 'react';
import { useStore, actions, commitLog, TEMPLATE_29N, DEMO_29N, hasData, type NightInput, type InputStatus } from '../../state/store';
import { useComputed } from '../../state/compute';
import { checkInput, parseCsv, ResultsFileSchema } from '../../engine/validate';
import { FAMILIES, SEAT_ORDER, FOCUS, type FamilyId } from '../../data/families';
import { fmt, pct, dateTime, short, useColor, range } from '../format';
import { STATUS_LABEL } from '../App';

const FAM_OPTIONS = (Object.keys(FAMILIES) as FamilyId[]).filter((f) => f !== 'LOC');
const guessFamily = (name: string): FamilyId => {
  const n = name.toLowerCase();
  if (/psc|psoe/.test(n)) return 'PSC'; if (/erc|esquerra/.test(n)) return 'ERC'; if (/vox/.test(n)) return 'VOX';
  if (/\bpp\b|popular|albiol/.test(n)) return 'PP'; if (/sumar|comuns|comú|frente|podem/.test(n)) return 'COM'; if (/junts/.test(n)) return 'JUN';
  if (/\bcup\b/.test(n)) return 'CUP'; if (/guanyem/.test(n)) return 'GBE'; if (/ciutadans|ciudadanos|c's|\bcs\b/.test(n)) return 'CS'; if (/aliança|alianca/.test(n)) return 'AC';
  return 'ALT';
};

export function Night() {
  const input = useStore((s) => s.input);
  const log = useStore((s) => s.log);
  const rev = useStore((s) => s.rev);
  const c = useComputed();
  const color = useColor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string>('');
  const warns = hasData(input) || input.candidates.some((x) => x.votes) ? checkInput(input) : [];
  const set = (fn: (i: NightInput) => NightInput) => actions.setInput((i) => ({ ...fn(i), status: i.status === 'empty' ? 'provisional' : i.status }));
  const cand = input.candidates.reduce((a, x) => a + (x.votes || 0), 0);
  const voters = cand + (input.blank || 0) + (input.null || 0);

  async function onFile(f: File) {
    const text = await f.text();
    try {
      if (/\.json$/i.test(f.name) || text.trim().startsWith('{')) {
        const r = ResultsFileSchema.safeParse(JSON.parse(text));
        if (!r.success) { setMsg(`JSON no vàlid: ${r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`); return; }
        const d = r.data;
        actions.replaceInput({ census: d.census, blank: d.blank, null: d.null, scrutinized: d.scrutinized, status: d.status ?? 'provisional', updatedAt: new Date().toISOString(), source: f.name,
          candidates: d.candidates.map((x, i) => ({ id: `f${Date.now()}${i}`, ...x })) }, `Importat ${f.name}`);
      } else {
        const d = parseCsv(text);
        if (!d.rows.length) { setMsg('CSV sense files de candidatures. Format: candidatura;vots, amb files opcionals cens, blanc i nuls.'); return; }
        actions.replaceInput({ census: d.census, blank: d.blank, null: d.null, status: 'provisional', scrutinized: input.scrutinized, updatedAt: new Date().toISOString(), source: f.name,
          candidates: d.rows.map((x, i) => ({ id: `f${Date.now()}${i}`, name: x.name, family: guessFamily(x.name), votes: x.votes })) }, `Importat ${f.name}`);
      }
      setMsg(`Importat ${f.name}. Revisa l'espai assignat a cada candidatura.`);
    } catch (e) { setMsg(`No s'ha pogut llegir el fitxer: ${(e as Error).message}`); }
  }
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ election: 'G2026-29N', status: input.status, scrutinized: input.scrutinized, census: input.census, blank: input.blank, null: input.null, candidates: input.candidates.map(({ name, family, votes }) => ({ name, family, votes })) }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `badalona-29N-${input.status}.json`; a.click();
  };

  return (
    <>
      <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div><p className="eb">05 · ELECTION NIGHT</p><h2 className="sec" style={{ marginTop: 6 }}>Resultats de les generals del 29N a Badalona</h2>
          <p className="q">Introducció manual o importació de fitxer. No hi ha cap connexió automàtica amb l'escrutini: les dades són les que s'hi introdueixen.</p></div>
      </header>

      <div className="row" style={{ marginTop: 18 }}>
        <section className="s7">
          <div className="grid4">
            <div className="field"><label htmlFor="st">Estat de les dades</label>
              <select id="st" className="in" value={input.status} onChange={(e) => actions.setInput((i) => ({ ...i, status: e.target.value as InputStatus }))}>
                {(['empty', 'provisional', 'definitive', 'demo'] as InputStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select></div>
            <div className="field"><label htmlFor="sc">% escrutat</label><input id="sc" type="number" min={0} max={100} step={0.1} inputMode="decimal" defaultValue={input.scrutinized ?? ''} key={`sc${rev}`} onBlur={(e) => set((i) => ({ ...i, scrutinized: e.target.value === '' ? undefined : Math.min(100, Math.max(0, +e.target.value)) }))} /></div>
            <div className="field"><label htmlFor="ce">Cens</label><input id="ce" type="number" min={0} inputMode="numeric" defaultValue={input.census ?? ''} key={`ce${rev}`} onBlur={(e) => set((i) => ({ ...i, census: e.target.value === '' ? undefined : Math.max(0, Math.round(+e.target.value)) }))} /></div>
            <div className="field"><label>Participació</label><div className="in num" style={{ display: 'flex', alignItems: 'center', background: 'transparent' }}>{input.census && voters ? pct((100 * voters) / input.census) : '–'}</div></div>
            <div className="field"><label htmlFor="bl">Vots en blanc</label><input id="bl" type="number" min={0} inputMode="numeric" defaultValue={input.blank || ''} key={`bl${rev}`} onBlur={(e) => set((i) => ({ ...i, blank: Math.max(0, Math.round(+e.target.value || 0)) }))} /></div>
            <div className="field"><label htmlFor="nu">Vots nuls</label><input id="nu" type="number" min={0} inputMode="numeric" defaultValue={input.null || ''} key={`nu${rev}`} onBlur={(e) => set((i) => ({ ...i, null: Math.max(0, Math.round(+e.target.value || 0)) }))} /></div>
            <div className="field"><label>Votants</label><div className="in num" style={{ display: 'flex', alignItems: 'center', background: 'transparent' }}>{voters ? fmt(voters) : '–'}</div></div>
            <div className="field"><label>Vots vàlids</label><div className="in num" style={{ display: 'flex', alignItems: 'center', background: 'transparent' }}>{cand ? fmt(cand + (input.blank || 0)) : '–'}</div></div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div className="cand xs mute" style={{ borderBottom: '1px solid var(--ink)' }}><span>Candidatura</span><span>Espai municipal</span><span style={{ textAlign: 'right' }}>Vots</span><span /></div>
            {input.candidates.map((x) => (
              <div className="cand" key={x.id}>
                <input className="in" aria-label="Nom de la candidatura" key={`n${x.id}${rev}`} defaultValue={x.name} onBlur={(e) => set((i) => ({ ...i, candidates: i.candidates.map((y) => (y.id === x.id ? { ...y, name: e.target.value || y.name } : y)) }))} />
                <select className="in" aria-label="Espai municipal" value={x.family} onChange={(e) => set((i) => ({ ...i, candidates: i.candidates.map((y) => (y.id === x.id ? { ...y, family: e.target.value as FamilyId } : y)) }))}>
                  {FAM_OPTIONS.map((f) => <option key={f} value={f}>{FAMILIES[f].name}</option>)}
                </select>
                <input className="in num" style={{ textAlign: 'right' }} type="number" min={0} inputMode="numeric" aria-label={`Vots de ${x.name}`} defaultValue={x.votes || ''} key={`v${x.id}${rev}`}
                  onBlur={(e) => { const v = Math.max(0, Math.round(+e.target.value || 0)); if (v !== x.votes) set((i) => ({ ...i, candidates: i.candidates.map((y) => (y.id === x.id ? { ...y, votes: v } : y)) })); }} />
                <button className="icon" aria-label={`Treure ${x.name}`} onClick={() => set((i) => ({ ...i, candidates: i.candidates.filter((y) => y.id !== x.id) }))}>×</button>
              </div>
            ))}
          </div>
          <div className="btns" style={{ marginTop: 12 }}>
            <button className="btn ghost" onClick={() => set((i) => ({ ...i, candidates: [...i.candidates, actions.newCandidate()] }))}>+ Candidatura</button>
            <button className="btn solid" disabled={!hasData(input)} onClick={() => { commitLog('Desat manualment'); setMsg('Versió desada al registre.'); }}>Desar versió</button>
            <button className="btn ghost" onClick={() => fileRef.current?.click()}>Importar CSV o JSON</button>
            <button className="btn ghost" disabled={!hasData(input)} onClick={exportJson}>Exportar JSON</button>
            <input ref={fileRef} type="file" accept=".csv,.json,.txt,text/csv,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
          </div>
          <div className="btns" style={{ marginTop: 8 }}>
            <button className="btn ghost" onClick={() => { actions.replaceInput({ blank: 0, null: 0, candidates: TEMPLATE_29N(), status: 'empty' }, 'Plantilla 29N buida'); }}>Plantilla 29N buida</button>
            <button className="btn ghost" onClick={() => actions.replaceInput(DEMO_29N(), 'Escenari de demostració fictici')}>Carregar demostració (fictícia)</button>
          </div>
          {msg && <p className="small" style={{ marginTop: 10 }} role="status">{msg}</p>}
          {warns.length > 0 && <ul className="warns">{warns.map((w, i) => <li key={i} className={w.level}>{w.text}</li>)}</ul>}
          <details style={{ marginTop: 16 }} className="small">
            <summary style={{ cursor: 'pointer' }}>Format dels fitxers d'importació</summary>
            <p style={{ marginTop: 8 }}>CSV de dues columnes separades per punt i coma o coma: <span className="code">ERC + Podem;11300</span>. Files especials: <span className="code">cens</span>, <span className="code">blanc</span>, <span className="code">nuls</span>. L'espai municipal s'assigna pel nom i s'ha de revisar.</p>
            <p style={{ marginTop: 6 }}>JSON: <span className="code">{'{ "status": "provisional", "scrutinized": 87.5, "census": 155900, "blank": 820, "null": 640, "candidates": [{ "name": "ERC + Podem", "family": "ERC", "votes": 11300 }] }'}</span></p>
          </details>
        </section>

        <aside className="s5">
          <div style={{ position: 'sticky', top: 90 }}>
            <p className="eb">VISTA RÀPIDA</p>
            {hasData(input) ? (
              <>
                <p style={{ fontSize: 15, marginTop: 6 }}>ERC: <b className="num" style={{ fontSize: 28 }}>{c.proj.seats[FOCUS] ?? 0}</b> regidors · forquilla {range(c.sim.forks[FOCUS]!.seats[0], c.sim.forks[FOCUS]!.seats[1])} · sota el 5% en el {Math.round(c.sim.barrierShare)}% dels escenaris · PP amb majoria absoluta en el {Math.round(c.sim.govMajShare)}% · majoria alternativa en el {Math.round(c.sim.altShare)}%</p>
                <div style={{ display: 'flex', height: 26, marginTop: 10, gap: 1 }} aria-label="Repartiment de regidors">
                  {SEAT_ORDER.flatMap((f) => Array.from({ length: c.proj.seats[f] ?? 0 }, (_, i) => <span key={f + i} title={short(f)} style={{ flex: 1, background: color(f), outline: i === 0 ? undefined : undefined }} />))}
                </div>
                <p className="xs mute" style={{ marginTop: 6 }}>{SEAT_ORDER.filter((f) => c.proj.seats[f]).map((f) => `${short(f)} ${c.proj.seats[f]}`).join(' · ')}</p>
                <a className="btn" href="#overview" style={{ display: 'inline-block', marginTop: 14, textDecoration: 'none' }}>Veure l'Overview →</a>
              </>
            ) : <p className="small mute" style={{ marginTop: 6 }}>Sense dades del 29N. Introdueix els vots o importa un fitxer.</p>}

            <p className="eb" style={{ marginTop: 28 }}>REGISTRE D'ACTUALITZACIONS</p>
            {log.length === 0 ? <p className="small mute" style={{ marginTop: 6 }}>Encara no hi ha versions desades.</p> : (
              <ol style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
                {log.slice(0, 12).map((l, i) => (
                  <li key={l.at + i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }}>
                    <span><b>{dateTime(l.at)}</b> · {STATUS_LABEL[l.status]}{l.scrutinized != null ? ` · ${l.scrutinized}%` : ''}<br /><span className="mute">{l.note} · ERC {fmt(l.input.candidates.filter((x) => x.family === FOCUS).reduce((a, x) => a + x.votes, 0))} vots</span></span>
                    <button className="btn ghost" style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => actions.replaceInput(structuredClone(l.input), `Recuperada la versió de ${dateTime(l.at)}`)}>Recuperar</button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
