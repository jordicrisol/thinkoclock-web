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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Granollers el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>A Granollers el vot municipal del PSC gairebé no es mou amb les generals: 43,3%, 43,1% i 41,0% a les municipals, mentre a les generals passava del 17,7% al 25,9% i al 38,8%. Per això el seu β és molt baix (0,05).</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N; (2) aplicació de β per espai; (3) percentatges fixos de Primàries, Aliança Catalana i llistes locals; (4) normalització al 100% dels vàlids (blanc inclòs); (5) transferències de l'equip cap a Aliança Catalana i Vox; (6) hipòtesi de l'efecte Barnusell; (7) repartiment D'Hondt de 25 regidors amb barrera del 5%. La CUP no es presenta al 29N: el seu espai es manté al nivell municipal de 2023.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Granollers, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['PSC', 'ERC', 'COM', 'PP', 'VOX', 'JUN', 'CUP'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat, sense vot exterior). Vox no es va presentar el 2015 i la CUP no ho va fer a les generals 2015 i 2019A, per això en aquests espais n és menor. Els β s'han fixat a partir dels pendents observats entre parells (PSC −0,02 i −0,16; ERC 0,39 i 0,27; Junts 0,72 i 1,19; PP 0,42 i 0,42; Comuns, ràtio estable 0,31–0,40), arrodonits cap a la prudència. Junts és l'únic espai que segueix les generals gairebé un a un.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Paràmetres fixats amb l'equip el 28/11/2026 que no surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Barnusell</td><td>+1 punt</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip. Ja era cap de llista el 2023: aquest punt s'afegeix al seu efecte de 2023, que ja és a la base</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Es pren d'ERC i Junts fins al 50% del seu vot</td></tr>
            <tr><td>Primàries Granollers</td><td>6,75%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Es presenta (decisió de l'equip). Resultat de 2023; sense equivalent a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Opta a regidors (2 el 2023)</td></tr>
            <tr><td>Aliança Catalana: base</td><td>2,0%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Es presenta (decisió de l'equip); no és al 29N. Vot nou i d'altres espais, pres proporcionalment. Parlament 2024 a Granollers: 3,44%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà</td></tr>
            <tr><td>Aliança absorbeix Primàries</td><td>50% del seu vot</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip (28/11/2026). Per secció, AC (Parlament 2024) i Primàries (2023) correlacionen +0,55</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Primàries baixa a ≈3,3% i perd els regidors</td></tr>
            <tr><td>Aliança absorbeix Junts</td><td>25% del seu vot</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip (centre). Correlació per secció +0,63; el CEO de juliol de 2026 dona AC del 3,8% al 15,1% i Junts del 21,6% a l'11,8% al Parlament</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Junts baixa a ≈8%</td></tr>
            <tr><td>Aliança pren al PSC</td><td>1 punt</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip: vot Barnusell del centre de la ciutat. A les 10 seccions amb més AC el 2024, el PSC hi va treure 2.144 vots el 2023</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Directe sobre la majoria</td></tr>
            <tr><td>Vox al vot obrer</td><td>+1 punt del PSC, +0,5 de la resta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip. Per secció, Vox (Parlament 2024) correlaciona +0,76 amb el vot municipal del PSC i −0,67 amb la participació: creix als barris on el PSC és fort i es vota poc. S'afegeix al que ja marquin les generals (β 0,8): amb els resultats del 29N, cal revisar-lo per no comptar dues vegades el mateix creixement</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Directe sobre la majoria</td></tr>
            <tr><td>CUP-Amunt i Comuns</td><td>Es presenten</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip. CUP: 4,89% el 2023, a 34 vots del 5%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt si la CUP passa la barrera: un regidor</td></tr>
            <tr><td>Podemos dins ERC</td><td>2,2 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N; Podemos 3,9% a Granollers a les europees 2024 (mateixa proporció que el model de referència: 3 punts per un 5,3%)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà. Passa d'ERC a l'espai Comuns abans del model</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>414 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 690 vots de la CUP el 23J</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix (≈ 0,1 punts municipals)</td></tr>
            <tr><td>Ciutadans</td><td>No es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Previsió per al 2027</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>L'1,1% de 2023 es reparteix en normalitzar</td></tr>
            <tr><td>Llistes locals</td><td>5,1%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Observat el 2023 (5,13%: Tria, Valents, País con Gestores, 3e)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>PSC: error normal, σ = {String(DEFAULT_SIM.sigmaPSC).replace('.', ',')} punts (a la prova cap enrere, amb l'oferta local coneguda, l'error és inferior a 1 punt; marge ampli).</li>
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
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals) amb les llistes sense equivalent general fixades al seu resultat real, l'error del PSC ha estat de +0,7 punts (2019) i +0,3 punts (2023); el de l'ERC, de −0,8 i −1,0; el de Junts, de −0,7 i −0,4; el del PP, de −0,2 i −0,1. Si aquestes llistes es fixen al resultat de l'elecció anterior, l'error del PSC puja a +4,6 punts (2019) i +6,2 punts (2023), perquè Primàries (2019) i Vox i les llistes locals (2023) no tenien base municipal. La principal font d'incertesa a Granollers és l'oferta local, no les generals: per això Primàries, Aliança Catalana i les llistes locals són hipòtesis explícites al Scenario Lab, i la σ del PSC (3,0) només cobreix la part que depèn de les generals.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 2015, 2019 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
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
            <li>Comuns tractats com un bloc tot i les llistes separades el 2015 i el 2019.</li>
            <li>Primàries, Aliança Catalana i llistes locals són percentatges fixos: el model no els fa dependre de les generals.</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual.</li>
            <li>No preveu altres llistes noves ni canvis de candidatura de l'oposició.</li>
            <li>Generals sense vot exterior (Generalitat): una diferència mínima respecte de l'escrutini definitiu de l'Interior.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.1</b> · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Lectura de l'equip: Aliança Catalana absorbeix el 50% de Primàries, el 25% de Junts i 1 punt del PSC (base pròpia 2%); Vox guanya 1 punt del PSC al vot obrer i 0,5 de la resta. L'escenari v1.0 es pot recuperar al Scenario Lab.</td></tr>
            <tr><td>v1.0 · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock calibrat amb l'històric de Granollers. β PSC 0,05. Primàries i Aliança Catalana com a llistes fixes amb opció a regidors. CUP mantinguda al 2023 (no es presenta al 29N). Efecte Barnusell +1. σ PSC 3,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
