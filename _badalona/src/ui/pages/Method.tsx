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
          <p>És un <b>model exploratori</b>: tradueix un resultat de generals a un escenari municipal a partir de com s'han relacionat totes dues eleccions a Badalona el 2015, el 2019 i el 2023. <b>No és una predicció estadística validada.</b> Amb tres parells d'eleccions, cap correlació és estadísticament significativa, i el 2019 ERC va anar en coalició amb Guanyem: per a ERC només hi ha dos parells útils.</p>
          <p>A Badalona el que separa les municipals de les generals és Albiol: el PP fa entre 2,3 i 5,8 vegades el seu vot general (55,7% a les municipals de 2023 i 16,6% al 23J), i en pren de tots els espais, inclòs Vox (0,17). El PSC fa a les municipals entre un terç i dos terços del seu vot general (ràtio 0,36 el 2023). ERC va fer 1,11 vegades el seu vot general el 2015 i 0,79 el 2023. Per això els β són baixos o moderats (ERC i PSC 0,3): un canvi a les generals es tradueix només en part a les municipals. <b>Per al PP, β = 0</b> (decisió de l'equip, 30/11/2026): al 29N Albiol era el cap de llista del PP per Barcelona, i la pujada del PP a Badalona (del 16,6% al 22,9%) és el mateix vot personal que ja és a la base municipal. El vot municipal del PP es mou només per Aliança Catalana i pel retorn al PSC.</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids, amb els ajustos del 29N (Podemos i exvotants de la CUP dins la llista d'ERC); (2) aplicació de β per espai sobre les municipals de 2023; (3) Guanyem amb percentatge fix (no té equivalent a les generals); (4) Cs i CUP no es presenten i surten del càlcul; (5) normalització al 100% dels vàlids (blanc inclòs); (6) Aliança Catalana fins al percentatge fixat, presa de cada espai segons un pes orientat per les correlacions per seccions; (7) efecte Albiol addicional (per defecte 0) i retorn al PSC (punts del PP al PSC); (8) efecte Montornès (per defecte 0); (9) repartiment D'Hondt de 27 regidors amb barrera del 5%.</p>
          <p><b>La barrera del 5%.</b> Amb 27 regidors, el 5% dels vàlids equival a 1,35 regidors: qui queda per sota no en té cap, i qui la supera n'obté almenys 1. El 2023 ERC va fer el 7,6% i Junts es va quedar fora amb el 4,8%. Junts, Vox, Cs i les llistes locals van sumar un 7,6% de vot sense representació, que va permetre al PP fer 18 regidors amb el 55,7%. Per això el producte mesura el % d'escenaris amb ERC per sota del 5%.</p>
          <p><b>Alcaldia.</b> Si cap candidat no obté 14 vots al ple, és alcalde el cap de la llista més votada (LOREG, art. 196): Albiol, en tots els escenaris del model. Per això el producte mesura si el PP té majoria absoluta i si hi ha una majoria alternativa amb ERC (PSC + ERC + Comuns + Guanyem, amb Junts o sense). Una suma aritmètica no implica que el pacte sigui possible.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Relacions observades i coeficients</h2><p className="q">Vot municipal respecte del vot general a Badalona, per espai. Calculat a partir de les dades oficials.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Espai</th><th>n</th><th>r de Pearson</th><th>Pendent</th><th>Ràtio M/G (2015 · 2019 · 2023)</th><th>β v{MODEL_VERSION}</th></tr></thead>
          <tbody>{(['ERC', 'PP', 'PSC', 'COM', 'JUN', 'VOX', 'CS'] as FamilyId[]).map((f) => { const s = stats(f); return (
            <tr key={f}><td><span className="dot" style={{ background: color(f) }} />{FAMILIES[f].short}</td><td>{s.n}</td><td>{d2(s.r)}</td><td>{d2(s.slope)}</td><td>{s.ratios.map((x) => d2(x)).join(' · ')}</td><td><b>{d2(DEFAULT_PARAMS.families[f as keyof typeof DEFAULT_PARAMS.families].beta)}</b></td></tr>); })}</tbody>
        </table></div>
        <p className="src">Totes les eleccions són oficials i completes (Generalitat; a les generals 2023 coincideixen amb l'Interior al municipi, excepte Sumar, +11 vots). ERC: n = 2 perquè el 2019 va anar amb Guanyem. Vox no es va presentar a les municipals de 2015. Pendents observats entre parells: PP −0,41 i 1,78; PSC 0,63 i −0,46; Comuns −0,16 i 0,45; Junts 1,91; Vox 0,10 i 0,24. El vot d'Albiol fa que els pendents canviïn de signe d'un parell a l'altre: els β s'han fixat a la baixa (PSC i ERC 0,3; Comuns 0,4; Vox 0,2) i, per al PP, a 0 des del 30/11/2026. Junts manté una ràtio estable (1,15 · 0,94 · 0,92) i un pendent alt: β 0,7, com a Viladecans. Comuns 2015: només ICV-EUiA (Guanyem anava per separat), per això la ràtio d'aquell any és baixa.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis manuals</h2><p className="q">Paràmetres fixats amb l'equip el 29/11/2026 que no surten de les dades oficials. Es poden modificar al Scenario Lab, però el valor de referència no canvia sense registrar-ho.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th>Valor v{MODEL_VERSION}</th><th style={{ textAlign: 'left' }}>Origen</th><th style={{ textAlign: 'left' }}>Efecte</th></tr></thead>
          <tbody>
            <tr><td>Candidatures 2027</td><td>Tothom per separat</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026): PP, PSC, ERC (sola), Badalona en Comú Podem, Guanyem (Marcel Vivet), Junts (Mercè Escudero), Vox i Aliança Catalana. No es presenten Cs ni la CUP</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Base de l'escenari. Una coalició ERC + Guanyem (com el 2019) s'hauria de modelar a part</td></tr>
            <tr><td>Efecte Montornès</td><td>0 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026). Montornès ja era el cap de llista el 2023: el seu efecte d'aleshores és a la base. Si es modifica, es pren primer de PSC, Comuns i Guanyem (fins al 50% del seu vot)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: +2 punts donen 3 regidors i baixen el risc de quedar sota el 5% del 12% a l'1,5% dels escenaris</td></tr>
            <tr><td>Efecte Albiol</td><td>Igual que el 2023</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026). El 55,7% del PP de 2023 ja és a la base. El paràmetre (punts que guanya o perd el PP) es reparteix en proporció al vot de la resta</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Molt alt: amb −5 punts, PP 16; amb −10, PP 14 i majoria absoluta en el 73% dels escenaris. Només amb uns −12 punts (PP ≈ 43%) baixa a 13</td></tr>
            <tr><td>Guanyem Badalona en Comú</td><td>6,11% (punt de partida)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Resultat de 2023 (5.499 vots); sense equivalent a les generals (la CUP no es presenta a les municipals de Badalona)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Competeix amb ERC al mateix territori (correlació per seccions +0,72). El 2023 va superar el 5% per només uns 1.000 vots</td></tr>
            <tr><td>Relleu de Dolors Sabater</td><td>2.500 vots de Guanyem a ERC</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (29/11/2026): Marcel Vivet substitueix Dolors Sabater (alcaldessa 2015-2018 i cap de llista des del 2015), i una part del seu vot personal passa a ERC. 2.500 vots són el 45% del vot de Guanyem de 2023 i uns 2,8 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: ERC passa del 7,3% al 10,1% i de 2 a 3 regidors, i el risc de quedar sota el 5% baixa del 12% al 0,6%. Guanyem baixa al 3,2% i perd el regidor (ja amb 1.000 vots quedaria al 4,9%). El bloc d'esquerres continua sumant 9</td></tr>
            <tr><td>Aliança Catalana</td><td>4% dels vàlids</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Es presenta. Decisió de l'equip (30/11/2026): absorbeix vot però queda per sota del 5% i no entra al ple. Parlament 2024 a Badalona: 1,8% (1.508 vots); màxim per secció, 5%. No es presenta a les generals</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà: pren uns 4 punts, sobretot de Junts, ERC i el PP. Entra al ple en una part dels escenaris (forquilla 0–2). Amb el 6%, entra amb 1 regidor</td></tr>
            <tr><td>Retorn al PSC</td><td>3,5 punts del PP</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Decisió de l'equip (30/11/2026): una part del vot socialista que el 2023 va anar a Albiol torna al PSC. Amb els resultats del 29N, uns 3.800 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Alt: PSC de 4 a 5 regidors (16,0%, forquilla 4–6); PP 51,2%, 18 (16–19)</td></tr>
            <tr><td>D'on surt el vot d'Aliança</td><td>Pesos per espai</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>De cada espai en proporció a pes × vot: Junts 0,35 · PP 0,25 · ERC 0,2 · Guanyem 0,15 · Vox 0,1 · PSC 0,03 · Comuns 0,03. Orientats per les correlacions per seccions entre AC (Parlament 2024) i les municipals de 2023 (n = 149): Junts +0,68, Guanyem +0,68, ERC +0,61, Comuns +0,43, Vox −0,41, PSC −0,54, PP −0,58. Els pesos del PP i Vox són de criteri (proximitat de discurs; PP 0,25 des del 30/11/2026)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà per a ERC: AC n'arrossega una part del vot catalanista. Correlacions ecològiques</td></tr>
            <tr><td>Podemos dins ERC</td><td>2,8 punts</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Llista conjunta ERC–Podem al 29N. Podemos va fer el 5,1% a Badalona a les europees de 2024; el 55% dins ERC, com a Roses i Manresa. Es trasllada a l'espai Comuns (Podem anava dins Badalona en Comú Podem el 2019 i el 2023)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Mitjà: amb β 0,3, evita comptar Podem com a creixement d'ERC</td></tr>
            <tr><td>Exvotants CUP dins ERC</td><td>836 vots</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>60% dels 1.394 vots de la CUP el 23J (la CUP no es presenta al 29N)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Baix</td></tr>
            <tr><td>Llistes locals</td><td>1,32%</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>2023: Valents, Badalona Suma - Ara Pacte Local i FNC</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Compten per a la barrera; sense escons</td></tr>
            <tr><td>Participació</td><td>0,90</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Votants municipals / votants generals: 0,82 (2015), 0,85 (2019), 0,92 (2023)</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Només per als vots absoluts estimats</td></tr>
          </tbody></table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions Monte Carlo amb llavor configurable ({DEFAULT_SIM.seed}). A cada simulació s'afegeix un error al vot municipal estimat i es torna a fer el repartiment:</p>
          <ul style={{ paddingLeft: 18 }}>
            <li>ERC: error normal, σ = {String(DEFAULT_SIM.sigmaFocus).replace('.', ',')} punts (ERC al 7,6% el 2023: la σ és proporcionalment alta, perquè la barrera és a menys de 3 punts).</li>
            <li>PSC: {String(DEFAULT_SIM.rivalCorr).replace('.', ',')} × error d'ERC + error normal σ = {String(DEFAULT_SIM.sigmaRival).replace('.', ',')}. ERC i PSC competeixen pel vot d'esquerra de l'oposició.</li>
            <li>PP: error normal σ = {String(DEFAULT_SIM.sigmaGov).replace('.', ',')} punts. L'efecte Albiol és la principal incertesa del ple (37,6% el 2019, 55,7% el 2023).</li>
            <li>Aliança Catalana: error normal σ = {String(DEFAULT_SIM.sigmaAC).replace('.', ',')} punts sobre el percentatge fixat (llista nova a Badalona).</li>
            <li>Resta: error normal σ = {String(DEFAULT_SIM.otherA).replace('.', ',')} + {String(DEFAULT_SIM.otherB).replace('.', ',')} × percentatge de la candidatura.</li>
            <li>Un espai per sota del 0,05% desapareix; després es renormalitza al 100%. La barrera del 5% s'aplica a cada simulació.</li>
          </ul>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats (80% central). <b>Terminologia:</b> «percentatge d'escenaris simulats» (amb ERC sota el 5%, amb majoria absoluta del PP, amb una majoria alternativa de 14…). No és una probabilitat electoral calibrada.</p>
          <p>Paràmetres actuals: σ ERC {String(sim.sigmaFocus).replace('.', ',')} · σ PP {String(sim.sigmaGov).replace('.', ',')} · correlació PSC {String(sim.rivalCorr).replace('.', ',')} · σ AC {String(sim.sigmaAC).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}.</p>
        </div>
      </section>

      <section className="block">
        <header><h2 className="sec">Prova cap enrere</h2></header>
        <div className="prose">
          <p>Aplicant el model a eleccions conegudes (municipal anterior + β × canvi a les generals, abans de normalitzar), l'error del PP ha estat de −5,9 punts (2019) i −15,0 (2023); el del PSC, de −3,1 i +8,8; el de Junts, de +1,8 i +0,2; el dels Comuns, de +0,2 el 2023. Per a ERC només es pot fer de 2015 a 2023 (el 2019 anava amb Guanyem): +3,3 punts. El model no veu l'efecte Albiol: el 2023 el PP va pujar 18 punts a les municipals mentre a les generals en pujava 10, i el PSC va baixar 5 mentre a les generals en guanyava 12. <b>A Badalona la principal font d'incertesa és el vot personal d'Albiol</b>, i per això és un paràmetre explícit al Scenario Lab (efecte Albiol) amb escenaris guardats de desgast.</p>
          <p>Validació automàtica (tests): el motor D'Hondt reprodueix exactament els plens de 27 regidors de 2015, 2019 i 2023 a partir dels vots oficials (i l'agent de dades, tots els plens des de 1979), i amb el 23J sense hipòtesis el model torna les municipals de 2023.</p>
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
            <li>Només tres parells general–municipal, i dos per a ERC (coalició amb Guanyem el 2019). Correlacions descriptives.</li>
            <li>β calibrats amb les mateixes eleccions de la prova (dins de la mostra).</li>
            <li>El vot personal d'Albiol no depèn de les generals: és un paràmetre manual (per defecte, igual que el 2023) i és el que més pesa en el ple.</li>
            <li>Guanyem i Aliança Catalana són percentatges fixos: el model no els fa dependre de les generals. El 4% d'Aliança i el retorn de 3,5 punts al PSC són hipòtesis de l'equip, sense enquesta.</li>
            <li>Els pesos d'Aliança s'orienten per correlacions ecològiques en 149 seccions (no és transferència individual de vot).</li>
            <li>No preveu coalicions noves (p. ex. ERC + Guanyem) ni altres llistes locals.</li>
            <li>Generals sense vot exterior (Generalitat): coincideixen amb l'escrutini de l'Interior al municipi.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v1.2</b> · 30/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Revisió de l'equip amb els resultats del 29N: β PP 0 (la pujada del PP a les generals no es trasllada a les municipals); Aliança Catalana al 4%, sense entrar al ple, i pes del PP 0,25; nou paràmetre de retorn al PSC, 3,5 punts del PP. Amb el 29N: PP 51,2%, 18 (16–19); PSC 16,0%, 5 (4–6); ERC 11,0%, 3 (2–4).</td></tr>
            <tr><td><b>v1.1</b> · 29/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Nova hipòtesi de l'equip: relleu de Dolors Sabater, 2.500 vots de Guanyem a ERC. Referència 23J: ERC 10,1%, 3 regidors (2–4); Guanyem 3,2%, sense regidors.</td></tr>
            <tr><td><b>v1.0</b> · 29/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor Think O'Clock (VILADECANS 2027, MANRESA 2027, ROSES 2027) calibrat amb l'històric de Badalona i centrat en ERC: regidors, barrera del 5%, majoria d'Albiol i majories alternatives. Ple de 27. β ERC, PSC i PP 0,3 · Comuns 0,4 · Junts 0,7 · Vox 0,2. Efecte Montornès 0; efecte Albiol 0; Guanyem 6,11%; Aliança 2%; Cs i CUP no es presenten. σ ERC 2,0 · σ PP 4,0.</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
