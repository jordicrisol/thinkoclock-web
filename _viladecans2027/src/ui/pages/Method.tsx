import { ALL_ELECTIONS, PAIRS, byId, familyShares } from '../../data/elections';
import { FAMILIES, EQUIVALENCES, type FamilyId } from '../../data/families';
import { DEFAULT_PARAMS, MODEL_VERSION } from '../../engine/model';
import { DEFAULT_SIM } from '../../engine/simulate';
import { useStore } from '../../state/store';
import { pct, fmt, useColor } from '../format';

// Correlacions descriptives calculades a partir de les dades (n = 3, no significatives)
function stats(f: FamilyId) {
  const pts = PAIRS.map(([g, m]) => [familyShares(byId(g))[f], familyShares(byId(m))[f]] as const).filter(([x, y]) => x != null && y != null) as [number, number][];
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), syy = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  return { n, r: n > 2 ? sxy / Math.sqrt(sxx * syy) : null, slope: n > 1 ? sxy / sxx : null, ratios: pts.map(([x, y]) => y / x) };
}
const d2 = (x: number | null) => (x == null ? '–' : x.toFixed(2).replace('.', ','));

export function Method() {
  const color = useColor();
  const params = useStore((s) => s.params), sim = useStore((s) => s.sim);
  const modified = JSON.stringify(params) !== JSON.stringify(DEFAULT_PARAMS) || JSON.stringify(sim) !== JSON.stringify(DEFAULT_SIM);
  return (
    <>
      <p className="eb">06 · DATA &amp; METHODOLOGY</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><h2 className="sec">El model en una frase</h2></header>
        <div className="prose">
          <p style={{ fontSize: 18 }}><span className="code">Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)</span></p>
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Viladecans el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N; (2) aplicació de β per espai; (3) llistes locals fixes; (4) normalització al 100% dels vàlids (blanc inclòs); (5) hipòtesi de l'efecte Olga; (6) repartiment D'Hondt de 25 regidors amb barrera del 5%.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Viladecans, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['PSC', 'ERC', 'COM', 'PP', 'VOX', 'JUN'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat; generals 2023 de l'Interior, amb vot exterior). Vox no es va presentar el 2015 i Cs no ho va fer a les generals 2023, per això en aquests espais n és menor. Els β s'han fixat a partir dels pendents observats, arrodonits cap a la prudència. ERC: el vot municipal es va estancar entre 2019 (17,8%) i 2023 (19,0%) mentre a les generals queia del 12,4% al 8,1%.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Paràmetres del briefing original que no surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Olga</td><td>+2 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip: vot de canvi que captava ERC i catalanisme de centre</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Es pren d'ERC i Junts fins al 50% del seu vot</td></tr>
            <tr><td>Podemos dins ERC</td><td>3 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N; Podemos 5,3% al Prat a les europees 2024</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà. Passa d'ERC a l'espai Comuns abans del model</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>148 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 246 vots de la CUP el 23J</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mínim (&lt; 0,1 punts)</td></tr>
            <tr><td>Cs, CUP, Aliança Catalana</td><td>No es presenten</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Previsió per al 2027</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El 3,4% de Cs es reparteix en normalitzar</td></tr>
            <tr><td>Llistes locals</td><td>4,9%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Observat el 2023 (4,87%)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>PSC: error normal, σ = {String(DEFAULT_SIM.sigmaPSC).replace('.', ',')} punts (l'error màxim observat a la prova cap enrere, ±3,2, amb marge).</li>
            <li>ERC: {String(DEFAULT_SIM.ercCorr).replace('.', ',')} × error del PSC + error normal σ = {String(DEFAULT_SIM.sigmaERC).replace('.', ',')}. A la prova cap enrere, el model fallava en sentit contrari per al PSC i l'ERC.</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats amb majoria absoluta». No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ PSC {String(sim.sigmaPSC).replace('.', ',')} · correlació ERC {String(sim.ercCorr).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model sense hipòtesis manuals a eleccions conegudes (municipal anterior + β × canvi a les generals), l'error del PSC ha estat de −1,2 punts (2019) i +2,9 punts (2023); el de l'ERC, de −6,0 i −2,3 punts (el model el subestima: té un vot local propi); el dels Comuns, de −1,3 i +0,5 punts. Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 2015 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Fonts i estat de les dades</h2><p className="q">Dades oficials, parcials i introduïdes es mantenen separades al codi. Els resultats del model sempre es mostren com a estimats.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Convocatòria</th><th>Data</th><th>Estat</th><th>Cens</th><th>Vàlids PSC</th><th style={{ textAlign: 'left' }}>Font i notes</th></tr></thead>
          <tbody>{ALL_ELECTIONS.map((e) => <tr key={e.id}><td>{e.label}</td><td>{e.date}</td><td className={e.status === 'official' ? 'pos' : ''} style={{ color: e.status !== 'official' ? 'var(--warn)' : undefined }}>{e.status === 'official' ? 'oficial' : 'parcial'}</td><td>{e.census ? fmt(e.census) : '–'}</td><td>{pct(familyShares(e).PSC ?? 0)}</td><td style={{ textAlign: 'left', whiteSpace: 'normal', fontSize: 13 }}>{e.source}{e.notes ? `. ${e.notes}` : ''}</td></tr>)}</tbody>
        </table></div>
      </section>

      <div className="row">
        <section className="block s6">
          <header><h2 className="sec">Limitacions</h2></header>
          <ul className="prose" style={{ paddingLeft: 18 }}>
            <li>Només tres parells general–municipal. Correlacions descriptives.</li>
            <li>β calibrats amb les mateixes eleccions de la prova (dins de la mostra).</li>
            <li>Municipals 2019 incompletes (PP, Vox, Junts).</li>
            <li>Comuns tractats com un bloc tot i les llistes separades el 2015 i el 2019.</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual.</li>
            <li>No preveu llistes noves ni canvis de candidatura d'altres partits.</li>
            <li>Sense geometries censals: no hi ha mapa.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.0</b> · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor independent i testat. β ERC 0,25 (estancament). Efecte Olga +2 (ERC i Junts). Podemos i CUP dins ERC. Correcció PSC→ERC retirada.</td></tr>
            <tr><td>v0 · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Simulador inicial (pàgina única). Correcció de biaix de 2,5 punts PSC→ERC, retirada perquè tractava com a creixement la resistència del vot municipal d'ERC.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
