import { ALL_ELECTIONS, PAIRS, byId, familyShares } from '../../data/elections';
import { FAMILIES, EQUIVALENCES, FOCUS, type FamilyId } from '../../data/families';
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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Manresa el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>A Manresa el vot municipal d'ERC es mou menys que el general: 23,1%, 28,1% i 23,7% a les municipals, mentre a les generals passava del 21,8% al 30,8% i al 16,0%. El PSC fa el mateix en sentit contrari (31,3% a les generals de 2023, 14,3% a les municipals). Per això els seus β són baixos (0,35 i 0,15).</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N (Podemos i exvotants de la CUP dins la llista d'ERC); (2) aplicació de β per espai sobre les municipals de 2023; (3) Impulsem amb percentatge fix; (4) els Comuns no es presenten: el seu vot va a ERC, PSC i Fem-CUP; Cs tampoc; (5) el vot del FNC de 2023 es reparteix entre Junts (Perramon), Aliança i el FNC; (6) normalització al 100% dels vàlids (blanc inclòs); (7) Aliança Catalana fins al percentatge fixat, presa de cada espai segons el pes de la regressió per seccions; (8) efecte Aloy; (9) repartiment D'Hondt de 25 regidors amb barrera del 5%. La CUP no es presenta al 29N: el seu espai es manté al nivell municipal de 2023.</p>
          <p><b>Alcaldia.</b> Si cap candidat no obté 13 vots al ple, és alcalde el cap de la llista més votada (LOREG, art. 196). Per això el producte mesura tres coses: si ERC és la llista més votada, si el govern actual (ERC, PSC i Impulsem) suma 13, i si existeix alguna majoria sense ERC (Junts + Impulsem + AC + FNC + PP + Vox, o Junts + PSC + Impulsem). Una suma aritmètica no implica que el pacte sigui possible.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Manresa, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['ERC', 'JUN', 'PSC', 'PP', 'VOX', 'COM', 'CUP'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat, sense vot exterior). Vox no es va presentar el 2015 i la CUP no ho va fer a les generals 2015 i 2019A, per això en aquests espais n és menor. Els β s'han fixat a partir dels pendents observats entre parells (ERC 0,56 i 0,30; PSC 0,77 i −0,02; PP 0,46 i 0,38; Vox 0,43 i 1,11), arrodonits cap a la prudència. Junts (0,19 i 6,05) no té una relació estable: el 2023 l'espai convergent es va dividir en tres llistes (Junts 20,0%, Impulsem 8,7%, FNC 6,5%), i el β 0,5 és un valor intermedi.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Paràmetres fixats amb l'equip el 28/11/2026 que no surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Aloy</td><td>+2 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (28/11/2026). Marc Aloy ja era cap de llista el 2019 i el 2023: aquests punts s'afegeixen al seu efecte d'aleshores, que ja és a la base</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Es pren de Junts i PSC fins al 50% del seu vot</td></tr>
            <tr><td>Aliança Catalana</td><td>14% dels vàlids</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (28/11/2026): «molt forta». Parlament 2024 a Manresa: 9,42% (2.812 vots). No es presenta al 29N</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt alt: 3–5 regidors</td></tr>
            <tr><td>D'on surt el vot d'Aliança</td><td>Pesos per espai</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Primer, el 45% del vot del FNC de 2023. La resta, de cada espai en proporció a pes × vot. Pesos: coeficients positius d'una regressió per seccions d'AC (Parlament 2024) sobre les municipals de 2023 (n = 52): Impulsem 0,4 · Vox 0,35 · Junts 0,25 · ERC 0,2 · PSC 0,1 · PP i Fem-CUP 0. Amb ERC, la correlació simple és només +0,08</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt alt. Amb la referència del 23J, AC pren 3,5 punts a Junts, 3,2 a ERC, 2,2 a Impulsem, 1,3 a Vox i 1,0 al PSC (a més dels 2,9 del FNC). El pes d'ERC és el paràmetre més sensible per al client</td></tr>
            <tr><td>FNC 2023 (Perramon)</td><td>40% a Junts · 45% a AC · 15% FNC</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Hipòtesi del model, pendent de validar per l'equip. Perramon va amb Junts (Pacte de la Llum, 6/3/2026); el FNC es torna a presentar sense ell. Per secció, FNC 2023 i AC 2024 correlacionen +0,65</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà. El FNC queda per sota del 5%</td></tr>
            <tr><td>Impulsem</td><td>8,74% (abans de pèrdues cap a AC)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Es presenta en solitari (decisió de l'equip; Joan Vila ho va confirmar el 6/5/2026). Resultat de 2023; sense equivalent a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: és el tercer soci del govern actual</td></tr>
            <tr><td>Comuns</td><td>No es presenten</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip. 3,7% el 2023 (918 vots, sense regidors)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El seu vot va a ERC, PSC i Fem-CUP, en proporció al vot de cadascú</td></tr>
            <tr><td>Podemos dins ERC</td><td>1,8 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N; Podemos 3,2% a Manresa a les europees 2024 (mateixa proporció que el model de referència: 3 punts per un 5,3%)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà. Passa d'ERC a l'espai Comuns abans del model</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>851 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 1.419 vots de la CUP el 23J (la CUP no es presenta al 29N)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix (≈ 0,4 punts municipals)</td></tr>
            <tr><td>Ciutadans</td><td>No es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Previsió per al 2027</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El 0,6% de 2023 es reparteix en normalitzar</td></tr>
            <tr><td>Llistes locals</td><td>0%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El 2023 no n'hi va haver</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>ERC: error normal, σ = {String(DEFAULT_SIM.sigmaFocus).replace('.', ',')} punts (a la prova cap enrere, l'error d'ERC ha estat de +1,0 i −3,5 punts).</li>
            <li>Junts: {String(DEFAULT_SIM.rivalCorr).replace('.', ',')} × error d'ERC + error normal σ = {String(DEFAULT_SIM.sigmaRival).replace('.', ',')}. ERC i Junts competeixen pel mateix vot; la distància entre tots dos té una σ d'uns 5 punts.</li>
            <li>Aliança Catalana: error normal σ = {String(DEFAULT_SIM.sigmaAC).replace('.', ',')} punts sobre el percentatge fixat (llista nova a Manresa).</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats» (amb ERC primera força, amb el govern actual a 13…). No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ ERC {String(sim.sigmaFocus).replace('.', ',')} · correlació Junts {String(sim.rivalCorr).replace('.', ',')} · σ AC {String(sim.sigmaAC).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals) amb les llistes sense equivalent general fixades al seu resultat real, l'error d'ERC ha estat de +1,0 punts (2019) i −3,5 punts (2023); el de Junts, de +1,3 i +4,2; el del PSC, de −1,9 i +0,3. L'avantatge d'ERC sobre Junts, que és el que decideix l'alcaldia, es va estimar bé el 2019 (error −0,3 punts) però el 2023 el model el va infravalorar 7,7 punts: Junts va perdre a les municipals el vot que se'n va anar a Impulsem i al FNC, i ERC va treure més vot local del que marcaven les generals. La principal font d'incertesa a Manresa és l'oferta de l'espai convergent i de la dreta independentista (Junts + Avenç, Impulsem, FNC, Aliança): per això són hipòtesis explícites al Scenario Lab.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 2015, 2019 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Fonts i estat de les dades</h2><p className="q">Dades oficials, parcials i introduïdes es mantenen separades al codi. Els resultats del model sempre es mostren com a estimats.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Convocatòria</th><th>Data</th><th>Estat</th><th>Cens</th><th>Vàlids ERC</th><th style={{ textAlign: 'left' }}>Font i notes</th></tr></thead>
          <tbody>{ALL_ELECTIONS.map((e) => <tr key={e.id}><td>{e.label}</td><td>{e.date}</td><td className={e.status === 'official' ? 'pos' : ''} style={{ color: e.status !== 'official' ? 'var(--warn)' : undefined }}>{e.status === 'official' ? 'oficial' : 'parcial'}</td><td>{e.census ? fmt(e.census) : '–'}</td><td>{pct(familyShares(e)[FOCUS] ?? 0)}</td><td style={{ textAlign: 'left', whiteSpace: 'normal', fontSize: 13 }}>{e.source}{e.notes ? `. ${e.notes}` : ''}</td></tr>)}</tbody>
        </table></div>
      </section>

      <div className="row">
        <section className="block s6">
          <header><h2 className="sec">Limitacions</h2></header>
          <ul className="prose" style={{ paddingLeft: 18 }}>
            <li>Només tres parells general–municipal. Correlacions descriptives.</li>
            <li>β calibrats amb les mateixes eleccions de la prova (dins de la mostra).</li>
            <li>Comuns tractats com un bloc tot i les llistes separades el 2015 i el 2019.</li>
            <li>Impulsem i Aliança Catalana són percentatges fixos i el repartiment del FNC és una hipòtesi: el model no els fa dependre de les generals.</li>
            <li>Els pesos d'Aliança surten d'una regressió ecològica per seccions (no és transferència individual de vot).</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual.</li>
            <li>No preveu altres llistes noves ni canvis de candidatura de l'oposició (el cap de llista del PSC encara no és conegut).</li>
            <li>Generals sense vot exterior (Generalitat): una diferència mínima respecte de l'escrutini definitiu de l'Interior.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.0</b> · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock (VILADECANS 2027) calibrat amb l'històric de Manresa i centrat en ERC: primera força, alcaldia i majories de govern. β ERC 0,35 · Junts 0,5 · PSC 0,15. Efecte Aloy +2; Aliança 14%; Impulsem, FNC i Aliança es presenten; Comuns i Cs no. σ ERC 3,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
