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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Mollet el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>A Mollet el vot municipal d'ERC segueix força el general: 16,7%, 23,0% i 16,7% a les municipals, mentre a les generals passava del 9,6% al 18,1% i al 10,1%. Els dos pendents observats són gairebé iguals (0,75 i 0,79): per això el β d'ERC és alt (0,75). El PSC també se'n contagia molt (β 0,7) i Vox, el que més (0,8).</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N (Podemos i exvotants de la CUP dins la llista d'ERC); (2) aplicació de β per espai sobre les municipals de 2023; (3) les llistes locals petites amb percentatge fix (no tenen equivalent general); la CUP, que no es presenta al 29N, manté el vot municipal de 2023; (4) Cs no es presenta i surt del càlcul; (5) normalització al 100% dels vàlids (blanc inclòs); (6) Aliança Catalana fins al percentatge fixat, presa de cada espai segons un pes orientat per les correlacions per seccions; (7) efecte Suárez; (8) repartiment D'Hondt de 25 regidors amb barrera del 5%.</p>
          <p><b>Ple de 25.</b> Mollet té entre 50.001 i 100.000 habitants: li corresponen 25 regidors (LOREG, art. 179), els mateixos des del 2007. Majoria absoluta: 13.</p>
          <p><b>Govern i majories.</b> El 2023 el PSC va treure 12 regidors, a 1 de la majoria absoluta, i governa amb el suport de Mollet en Comú (3). Per a ERC, el producte mesura els regidors, la posició (segona força o més), si el PSC recupera la majoria absoluta i quines sumes arriben a 13: PSC + Comuns, PSC + ERC o una alternativa sense el PSC (ERC + Comuns + Junts + CUP). Una suma aritmètica no implica que el pacte sigui possible.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Mollet, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['ERC', 'JUN', 'PSC', 'PP', 'VOX', 'COM', 'CS'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat, sense vot exterior). Vox no es va presentar a les municipals de 2015 ni de 2019. Els β s'han fixat a partir dels pendents observats entre parells (ERC 0,75 i 0,79; PSC 0,82 i 0,63; PP 0,43 i 0,34; Junts 1,44 i −0,2; Comuns 0,21 i 2,45, inestable), arrodonits cap a la prudència. Vox: ràtio 0,81 el 2023.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Valors provisionals (30/11/2026), pendents de validar per l'equip d'ERC Mollet. No surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Suárez</td><td>0 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pendent de l'equip. Sergi Suárez substitueix Marta Vilaret; EUiA continua dins la llista, sense coalició formal</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: cada punt equival a uns 190 vots municipals. Es pren de Comuns i PSC fins al 50% del seu vot</td></tr>
            <tr><td>Aliança Catalana</td><td>2% dels vàlids</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pendent de l'equip. Parlament 2024 a Mollet: 1,6% (343 vots). No es presenta a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix: per sota del 5% no entra al ple</td></tr>
            <tr><td>D'on surt el vot d'Aliança</td><td>Pesos per espai</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>De cada espai en proporció a pes × vot: Junts 0,35 · ERC 0,2 · Vox 0,15 · PP 0,1 · CUP 0,1 · Comuns 0,05 · PSC 0,05. Correlacions per seccions entre AC (Parlament 2024) i les municipals de 2023 (n = 31): ERC +0,39, Junts +0,26, Comuns +0,15, CUP +0,08, Vox −0,09, PSC −0,24, PP −0,41</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix amb el 2%. Són correlacions ecològiques, no transferències individuals</td></tr>
            <tr><td>Llistes locals petites</td><td>4,4%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Resultat de 2023: CMM (2,7%), Valents (1,0%) i Tots Junts per Mollet (0,6%), sense regidors</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
            <tr><td>CUP</td><td>Es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Guanyem Mollet - CUP: 1,9% el 2023, sense regidors. No es presenta a les generals 2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Sense escons</td></tr>
            <tr><td>Cs</td><td>No es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>1,6% el 2023 (309 vots)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El seu vot es reparteix en normalitzar</td></tr>
            <tr><td>Podemos dins ERC</td><td>2,5 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N. A Mollet Podemos és fort: 2 regidors el 2019 i 4,6% a les europees 2024</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà amb el β 0,75: no compta com a creixement d'ERC</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>167 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 278 vots de la CUP el 23J (la CUP no es presenta al 29N)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>ERC: error normal, σ = {String(DEFAULT_SIM.sigmaFocus).replace('.', ',')} punts (a la prova cap enrere, l'error d'ERC ha estat de +0,6 i −1,2 punts).</li>
            <li>PSC: {String(DEFAULT_SIM.rivalCorr).replace('.', ',')} × error d'ERC + error normal σ = {String(DEFAULT_SIM.sigmaRival).replace('.', ',')}. El PSC és el partit de govern; la distància entre tots dos té una σ d'uns 5 punts.</li>
            <li>Aliança Catalana: error normal σ = {String(DEFAULT_SIM.sigmaAC).replace('.', ',')} punts sobre el percentatge fixat (llista nova a Mollet).</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats» (amb ERC primera força, amb una majoria de 13…). No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ ERC {String(sim.sigmaFocus).replace('.', ',')} · correlació PSC {String(sim.rivalCorr).replace('.', ',')} · σ AC {String(sim.sigmaAC).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals) amb les llistes sense equivalent general fixades al seu resultat real, l'error d'ERC ha estat de +0,6 punts (2019) i −1,2 punts (2023); el del PSC, de −0,4 i −3,0; el dels Comuns, de −3,5 i +5,3. La distància ERC–PSC es va estimar amb un error d'1,0 i 1,8 punts. A Mollet el model encerta bé ERC; la principal incertesa és l'espai dels Comuns, que el 2019 es va dividir entre Mollet en Comú i Podemos.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 25 regidors de 2015, 2019 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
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
            <li>Les llistes locals i Aliança Catalana són percentatges fixos: el model no els fa dependre de les generals.</li>
            <li>Els pesos d'Aliança s'orienten per correlacions ecològiques en 31 seccions (no és transferència individual de vot).</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual (0 per defecte).</li>
            <li>Hipòtesis pendents de validar per l'equip d'ERC Mollet.</li>
            <li>Generals sense vot exterior (Generalitat), igual que l'escrutini de l'Interior al municipi.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.0</b> · 30/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock (ROSES i REUS 2027) calibrat amb l'històric de Mollet i centrat en ERC: regidors, posició, majoria absoluta del PSC i majories. Ple de 25. β ERC 0,75 · PSC 0,7 · Comuns 0,5 · Junts 0,6 · Vox 0,8 · PP 0,4. Efecte Suárez 0; Aliança 2%; llistes locals 4,4%; Cs no es presenta. σ ERC 3,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
