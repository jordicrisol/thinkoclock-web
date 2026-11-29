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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Roses el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa.</p>
          <p>A Roses el vot municipal d'ERC gairebé no segueix el general: 18,3%, 21,4% i 23,7% a les municipals, mentre a les generals passava del 13,9% al 21,7% i al 10,4%. El 2023, amb Joan Plana d'alcalde, la ràtio municipal/general va ser de 2,28. Per això el β d'ERC és baix (0,2). El PSC sí que se'n contagia més (β 0,45), i Vox i el PP molt (0,8 i 0,35).</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N (Podemos i exvotants de la CUP dins la llista d'ERC); (2) aplicació de β per espai sobre les municipals de 2023; (3) Lliures per Roses amb percentatge fix; (4) Cs no es presenta i surt del càlcul; Comuns i CUP no han tingut mai llista municipal a Roses i no hi afegeixen vot; (5) Gent del Poble no es presenta: un 10% del seu vot va a Aliança i la resta a ERC-SOM, PSC, Junts i Lliures en proporció al vot de cadascú; (6) normalització al 100% dels vàlids (blanc inclòs); (7) Aliança Catalana fins al percentatge fixat, presa de cada espai segons un pes orientat per les correlacions per seccions; (8) efecte Plana; (9) repartiment D'Hondt de 21 regidors amb barrera del 5%.</p>
          <p><b>Ple de 21.</b> Roses va superar els 20.000 habitants al padró de 2025 (INE: 20.365): a les municipals de 2027 li corresponen 21 regidors (LOREG, art. 179), si la xifra oficial de l'1 de gener de 2026, que publica el BOE a final de 2026, també els supera. El 2015, el 2019 i el 2023 el ple va ser de 17; el 2011, de 21. Les comparacions amb el 2023 es fan amb els vots de 2023 repartits en 21 regidors (ERC-SOM 5, PSC 5, Junts 3, Lliures, Gent del Poble, Vox i PP 2), a més del ple oficial.</p>
          <p><b>Alcaldia.</b> Si cap candidat no obté 11 vots al ple, és alcalde el cap de la llista més votada (LOREG, art. 196). El 2023 ERC-SOM va ser la més votada, però PSC, Junts i Gent del Poble van sumar 9 de 17. Per això el producte mesura tres coses: si ERC-SOM és la llista més votada, si alguna suma amb ERC-SOM arriba a 11, i si existeix alguna majoria sense ERC-SOM (PSC + Junts, amb Lliures o sense, o Junts + Lliures + PP + Vox + AC). Una suma aritmètica no implica que el pacte sigui possible.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Roses, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['ERC', 'JUN', 'PSC', 'PP', 'VOX', 'CS'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat; a les generals 2023 coincideixen amb l'Interior al municipi). Vox no es va presentar a les municipals de 2015 ni de 2019, per això en aquest espai n és menor. Els β s'han fixat a partir dels pendents observats entre parells (ERC 0,40 i −0,20; PSC 0,63 i 0,37; PP 0,60 i 0,13; Vox 1,11 el 2023), arrodonits cap a la prudència. Junts (0,72 i 7,50) no té una relació estable: el 2023 l'espai convergent es va dividir entre Junts (14,8%) i Lliures - Ara Pacte Local (10,3%), i el β 0,5 és un valor intermedi. Comuns i CUP no han tingut mai llista municipal: no tenen ràtio.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Paràmetres fixats amb l'equip el 29/11/2026 que no surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Efecte Plana</td><td>+4 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026). Plana ja era alcalde i cap de llista el 2023: aquests punts s'afegeixen al seu efecte d'aleshores, que ja és a la base (ràtio municipal/general 2,28)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt alt: sense l'efecte, ERC-SOM i PSC quedarien empatats a 6 regidors i ERC-SOM seria primera en el 59% dels escenaris. Es pren de Junts i PSC fins al 50% del seu vot</td></tr>
            <tr><td>Aliança Catalana</td><td>9% dels vàlids</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026). Parlament 2024 a Roses: 9,1% (512 vots). No es presenta a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: 2 regidors. Amb el 13%, 3</td></tr>
            <tr><td>D'on surt el vot d'Aliança</td><td>Pesos per espai</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Primer, el 10% del vot de Gent del Poble de 2023. La resta, de cada espai en proporció a pes × vot: Lliures 0,4 · Junts 0,3 · Vox 0,25 · ERC-SOM 0,15 · PP 0,1 · PSC 0,05. Orientats per les correlacions per seccions entre AC (Parlament 2024) i les municipals de 2023 (n = 11): Lliures +0,53, Junts +0,18, ERC −0,10, Vox −0,05, PP −0,34, PSC −0,70. El pes de Vox és de criteri</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt. Amb la referència del 23J, AC pren uns 1,8 punts a ERC-SOM. Amb 11 seccions, les correlacions són orientatives</td></tr>
            <tr><td>Gent del Poble</td><td>No es presenta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026). 9,6% i 2 regidors el 2023 (584 vots). Hipòtesi del model: 10% a Aliança i la resta a ERC-SOM, PSC, Junts i Lliures, en proporció al vot de cadascú (pesos modificables)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: és el vot municipal alliberat més gran. Amb el vot de Cs, suma uns 3,4 punts a ERC-SOM</td></tr>
            <tr><td>Lliures per Roses</td><td>10,29% (abans de pèrdues cap a AC)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Es presenta (decisió de l'equip). Resultat de 2023; sense equivalent a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà: 2 regidors, clau per a PSC + Junts</td></tr>
            <tr><td>Comuns, CUP i Cs</td><td>No es presenten</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Comuns i CUP no han tingut mai llista municipal a Roses. Cs: 1,7% el 2023 (103 vots)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El vot de Cs es reparteix en normalitzar</td></tr>
            <tr><td>Podemos dins ERC</td><td>1,4 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Pacte ERC–Podem per al 29N; Podemos 2,5% a Roses a les europees 2024 (mateixa proporció que a Manresa)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix, pel β 0,2: no compta com a creixement d'ERC</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>60 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 101 vots de la CUP el 23J (la CUP no es presenta al 29N)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt baix</td></tr>
            <tr><td>Llistes locals</td><td>0%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>El 2023 no n'hi va haver</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>ERC: error normal, σ = {String(DEFAULT_SIM.sigmaFocus).replace('.', ',')} punts (a la prova cap enrere, l'error d'ERC ha estat de −1,6 i −4,5 punts).</li>
            <li>PSC: {String(DEFAULT_SIM.rivalCorr).replace('.', ',')} × error d'ERC + error normal σ = {String(DEFAULT_SIM.sigmaRival).replace('.', ',')}. ERC i PSC es disputen la primera posició; la distància entre tots dos té una σ d'uns 5 punts.</li>
            <li>Aliança Catalana: error normal σ = {String(DEFAULT_SIM.sigmaAC).replace('.', ',')} punts sobre el percentatge fixat (llista nova a Roses).</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats» (amb ERC-SOM primera força, amb una majoria d'11…). No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ ERC {String(sim.sigmaFocus).replace('.', ',')} · correlació PSC {String(sim.rivalCorr).replace('.', ',')} · σ AC {String(sim.sigmaAC).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals) amb les llistes sense equivalent general fixades al seu resultat real, l'error d'ERC ha estat de −1,6 punts (2019) i −4,5 punts (2023); el de Junts, de +0,7 i +6,6; el del PSC, de −1,1 i +1,0. L'avantatge d'ERC sobre el PSC, que és el que decideix la primera posició, es va estimar bé el 2019 (error −0,5 punts) però el 2023 el model el va infravalorar 5,5 punts: ERC va treure molt més vot local del que marcaven les generals (efecte Plana) i Junts va perdre el vot que se'n va anar a Lliures. A Roses la principal font d'incertesa és el vot personal del cap de llista i l'oferta local (Gent del Poble, Lliures, Aliança): per això són hipòtesis explícites al Scenario Lab.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 17 regidors de 2015, 2019 i 2023 a partir dels vots oficials, i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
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
            <li>Ple de 21 pendent de la xifra oficial de població de l'1 de gener de 2026. Amb 17 regidors, tots els resultats canvien.</li>
            <li>Lliures per Roses i Aliança Catalana són percentatges fixos i el repartiment de Gent del Poble és una hipòtesi: el model no els fa dependre de les generals.</li>
            <li>Els pesos d'Aliança s'orienten per correlacions ecològiques en 11 seccions (no és transferència individual de vot).</li>
            <li>L'efecte de la candidatura de 2027 és un paràmetre manual i és el que més pesa en el resultat.</li>
            <li>Cap de llista de Junts per confirmar; no preveu altres llistes noves.</li>
            <li>Generals sense vot exterior (Generalitat): coincideixen amb l'escrutini de l'Interior al municipi.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.0</b> · 29/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock (VILADECANS 2027, MANRESA 2027) calibrat amb l'històric de Roses i centrat en ERC-SOM: primera força, alcaldia i majories. Ple de 21. β ERC 0,2 · Junts 0,5 · PSC 0,45 · Vox 0,8 · PP 0,35. Efecte Plana +4; Aliança 9%; Gent del Poble, Comuns, CUP i Cs no es presenten. σ ERC 3,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
