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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Lleida el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>A Lleida el vot municipal del PSC és molt més estable que el general: 24,7%, 23,6% i 27,4% a les municipals, mentre a les generals passava del 15,4% al 21,4% i al 34,7%. Els pendents observats són baixos (−0,17 i 0,29): per això el β del PSC és baix (0,3) i una pujada del PSC a les generals es trasllada poc a les municipals. ERC, en canvi, segueix força el general (β 0,8), igual que Vox (0,8) i el PP (0,6).</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N (Podemos i exvotants de la CUP dins la llista d'ERC); (2) aplicació de β per espai sobre les municipals de 2023; (3) les llistes locals i les que no tenen escons (Escons en Blanc) amb percentatge fix (no tenen equivalent general); la CUP, que no es presenta al 29N, manté el vot municipal de 2023; (4) Cs no es presenta i surt del càlcul; (5) normalització al 100% dels vàlids (blanc inclòs); (6) Aliança Catalana fins al percentatge fixat, presa de cada espai segons un pes; (7) vot útil dels Comuns cap al PSC; (8) efecte Larrosa; (9) repartiment D'Hondt de 27 regidors amb barrera del 5%.</p>
          <p><b>Ple de 27.</b> Lleida té entre 100.001 i 200.000 habitants: li corresponen 27 regidors (LOREG, art. 179). Majoria absoluta: 14.</p>
          <p><b>Govern i majories.</b> El 2023 el PSC va treure 9 regidors, a 5 de la majoria absoluta; PP, ERC i Junts en van treure 5 cadascun. Per al PSC, el producte mesura els regidors, si és la llista més votada (condició per conservar l'alcaldia si cap altra candidatura reuneix majoria absoluta a la investidura) i quines sumes arriben a 14: PSC + ERC, PSC + Junts, PSC + ERC + Comuns, o una alternativa sense el PSC (ERC + Junts + Comuns + CUP, o Junts + PP + Vox + Aliança). Una suma aritmètica no implica que el pacte sigui possible.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Lleida, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['PSC', 'ERC', 'JUN', 'PP', 'VOX', 'COM', 'CS'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat, sense vot exterior). Vox no es va presentar a les municipals de 2015. Els β s'han fixat a partir dels pendents observats entre parells (PSC −0,17 i 0,29; ERC 1,15 i 0,62; PP 0,32 i 0,85; Vox 0,46 i 1,17; Junts −1,14 i 2,07, inestable; Comuns 0,42 i 2,71, inestable), arrodonits cap a la prudència.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Valors provisionals (30/11/2026), pendents de validar per l'equip del PSC de Lleida. No surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Larrosa</td><td>0 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pendent de l'equip. Fèlix Larrosa, alcalde des del 2023, repeteix com a cap de llista, sense coalicions</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: cada punt equival a uns 470 vots municipals. Es pren d'ERC i Junts fins al 50% del seu vot</td></tr>
            <tr><td>Aliança Catalana</td><td>14% dels vàlids</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Hipòtesi de l'equip (30/11/2026): Aliança per davant del PP i de Junts, i el PP per davant de Junts. Parlament 2024 a Lleida: 6,8% (3.391 vots). No es presenta a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt alt: és la hipòtesi que més mou el ple</td></tr>
            <tr><td>Vot útil cap al PSC</td><td>1,5 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Hipòtesi de l'equip (30/11/2026): els Comuns no entren al ple i el seu vot de més va al PSC</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: decideix si els Comuns superen el 5% i un regidor del PSC</td></tr>
            <tr><td>D'on surt el vot d'Aliança</td><td>Pesos per espai</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>De cada espai en proporció a pes × vot: Junts 0,8 · PP 0,6 · ERC 0,1 · Vox 0,1 · CUP 0,05 · Comuns 0,05 · PSC 0,05 (hipòtesi de l'equip: Aliança creix sobretot des de Junts i el PP). Correlacions per seccions entre AC (Parlament 2024) i les municipals de 2023 (n = 81): Junts +0,40, CUP +0,30, Comuns +0,19, ERC +0,16, PP −0,19, PSC −0,33, Vox −0,42</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt amb el 14%. Les correlacions són ecològiques, no transferències individuals</td></tr>
            <tr><td>Llistes sense regidors</td><td>6,5%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Resultat de 2023: Activem Lleida - Ara Pacte Local (4,8%), Valents (1,0%) i Escons en Blanc (0,7%)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; el model no els assigna escons (Activem Lleida va quedar a 0,2 punts del 5%)</td></tr>
            <tr><td>CUP</td><td>Es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>CUP - Amunt: 4,6% el 2023, sense regidors. No es presenta a les generals 2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>A prop de la barrera</td></tr>
            <tr><td>Cs</td><td>No es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>1,3% el 2023 (638 vots)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El seu vot es reparteix en normalitzar</td></tr>
            <tr><td>Podemos dins ERC</td><td>1,5 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N. Podemos a Lleida: 2,5% a les europees 2024</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix: no compta com a creixement d'ERC</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>571 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 952 vots de la CUP el 23J (la CUP no es presenta al 29N)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>PSC: error normal, σ = {String(DEFAULT_SIM.sigmaFocus).replace('.', ',')} punts (a la prova cap enrere, l'error del PSC ha estat de +2,1 i −0,6 punts).</li>
            <li>ERC: {String(DEFAULT_SIM.rivalCorr).replace('.', ',')} × error del PSC + error normal σ = {String(DEFAULT_SIM.sigmaRival).replace('.', ',')}. ERC és el principal adversari per l'alcaldia; la distància entre tots dos té una σ d'unes 4,5 punts.</li>
            <li>Aliança Catalana: error normal σ = {String(DEFAULT_SIM.sigmaAC).replace('.', ',')} punts sobre el percentatge fixat (llista nova a les municipals de Lleida).</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats» (amb el PSC primera força, amb una majoria de 14…). No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ PSC {String(sim.sigmaFocus).replace('.', ',')} · correlació ERC {String(sim.rivalCorr).replace('.', ',')} · σ AC {String(sim.sigmaAC).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals) amb les llistes sense equivalent general fixades al seu resultat real, l'error del PSC ha estat de +2,1 punts (2019) i −0,6 punts (2023); el d'ERC, de −4,4 i −2,8; el de Junts, de −2,2 i +3,0; el del PP, de −2,4 i −3,1. El model encerta bé el PSC, però infravalora la llista municipal d'ERC. La distància entre el PSC i la segona força es va estimar amb un error de 6,5 punts el 2019 (any de l'alcaldia d'ERC) i de 2,5 el 2023.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 27 regidors de 2015, 2019 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Fonts i estat de les dades</h2><p className="q">Dades oficials, parcials i introduïdes es mantenen separades al codi. Els resultats del model sempre es mostren com a estimats.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Convocatòria</th><th>Data</th><th>Estat</th><th>Cens</th><th>Vàlids PSC</th><th style={{ textAlign: 'left' }}>Font i notes</th></tr></thead>
          <tbody>{ALL_ELECTIONS.map((e) => <tr key={e.id}><td>{e.label}</td><td>{e.date}</td><td className={e.status === 'official' ? 'pos' : ''} style={{ color: e.status !== 'official' ? 'var(--warn)' : undefined }}>{e.status === 'official' ? 'oficial' : 'parcial'}</td><td>{e.census ? fmt(e.census) : '–'}</td><td>{pct(familyShares(e)[FOCUS] ?? 0)}</td><td style={{ textAlign: 'left', whiteSpace: 'normal', fontSize: 13 }}>{e.source}{e.notes ? `. ${e.notes}` : ''}</td></tr>)}</tbody>
        </table></div>
      </section>

      <div className="row">
        <section className="block s6">
          <header><h2 className="sec">Limitacions</h2></header>
          <ul className="prose" style={{ paddingLeft: 18 }}>
            <li>Només tres parells general–municipal. Correlacions descriptives.</li>
            <li>β calibrats amb les mateixes eleccions de la prova (dins de la mostra).</li>
            <li>Les llistes locals i Aliança Catalana són percentatges fixos: el model no els fa dependre de les generals ni assigna escons a les llistes locals.</li>
            <li>Els pesos d'Aliança s'orienten per correlacions ecològiques en 81 seccions (no és transferència individual de vot).</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual (0 per defecte).</li>
            <li>Hipòtesis pendents de validar per l'equip del PSC de Lleida.</li>
            <li>Generals sense vot exterior (Generalitat), igual que l'escrutini de l'Interior al municipi.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.0</b> · 30/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock (MOLLET i REUS 2027) calibrat amb l'històric de Lleida i centrat en el PSC: regidors, primera posició, majoria absoluta i majories. Ple de 27. β PSC 0,3 · ERC 0,8 · Junts 0,5 · PP 0,6 · Vox 0,8 · Comuns 0,4. Hipòtesis de l'equip: Aliança 14% (pren sobretot de Junts i del PP) i vot útil dels Comuns al PSC 1,5 punts. Efecte Larrosa 0; llistes sense regidors 6,5%; Cs no es presenta. σ PSC 3,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
