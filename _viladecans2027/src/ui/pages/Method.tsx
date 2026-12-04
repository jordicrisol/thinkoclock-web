import { ALL_ELECTIONS, familyShares } from '../../data/elections';
import { FAMILIES, EQUIVALENCES, type FamilyId } from '../../data/families';
import { DEFAULT_PARAMS, MODEL_VERSION } from '../../engine/model';
import { DEFAULT_SIM } from '../../engine/simulate';
import MOTOR from '../../data/motor.json';
import { useStore } from '../../state/store';
import { pct, fmt, useColor } from '../format';

const d2 = (x: number | null | undefined) => (x == null ? '–' : x.toFixed(2).replace('.', ','));

/** Matriu comparativa de la validació retrospectiva (12 municipis, municipals 1995–2023). Font: _model/sortida/matriu_models.csv */
const MATRIX: [string, number, number, number][] = [
  ['S2 · Swing generals + autonòmiques (motor v2.0)', 3.32, 2.9, 27],
  ['G · Simulador v1.0 (β fixes, sense efecte Olga)', 3.67, 3.4, 21],
  ['A · Repetir la municipal anterior', 3.99, 3.8, 17],
];

export function Method() {
  const color = useColor();
  const params = useStore((s) => s.params), sim = useStore((s) => s.sim);
  const modified = JSON.stringify(params) !== JSON.stringify(DEFAULT_PARAMS) || JSON.stringify(sim) !== JSON.stringify(DEFAULT_SIM);
  const H = MOTOR.hipotesis_context as { id: string; nom: string; estat: string; justificacio: string }[];
  return (
    <>
      <p className="eb">07 · DATA &amp; METHODOLOGY</p>
      <section className="block" style={{ marginTop: 10 }}>
        <header><h2 className="sec">El model en una frase</h2></header>
        <div className="prose">
          <p style={{ fontSize: 18 }}><span className="code">Municipal 2027 = Municipal 2023 + β × (Generals 29N − Generals 23J)</span></p>
          <p>Motor estadístic <b>v{MODEL_VERSION}</b>. Els β no s'han fixat a mà: s'han estimat amb 12 municipis (Viladecans, Gavà, Sant Boi, Cornellà, Esplugues, Badalona, Granollers, Lleida, Manresa, Mollet, Reus i Roses) i 11 municipals, i s'han triat entre 17 models perquè és el que menys s'equivoca en eleccions que no ha vist. Al conjunt, al vot municipal hi arriben uns 6 de cada 10 punts del canvi a les generals, amb molta variació entre cicles.</p>
          <p>Ordre de càlcul: (1) percentatges de les generals sobre vots vàlids; ERC i Comuns del 29N com a bloc (Podem anava amb ERC); (2) β per espai i ràtio d'entrada per a les candidatures noves (Aliança Catalana i Alhora); (3) llistes locals al % de 2023; (4) normalització al 100% dels vàlids (blanc inclòs); (5) hipòtesis de context de l'equip, només si s'activen; (6) D'Hondt de 25 regidors amb barrera del 5%.</p>
          {modified && <p className="callout">Ara mateix el model té <b>paràmetres modificats</b> respecte de la v{MODEL_VERSION} (Scenario Lab). Tots els resultats del producte els fan servir.</p>}
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Validació fora de mostra</h2><p className="q">Per a cada municipal de 1995 a 2023, el model s'entrena només amb les eleccions anteriors i s'avalua amb el resultat real.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Model</th><th>Error mitjà (punts)</th><th>Regidors mal assignats per ple</th><th>Encert exacte de la 1a força</th></tr></thead>
          <tbody>{MATRIX.map(([n, e, s, h]) => <tr key={n}><td style={{ textAlign: 'left' }}>{n}</td><td>{d2(e)}</td><td>{String(s).replace('.', ',')}</td><td>{h}%</td></tr>)}</tbody>
        </table></div>
        <p className="src">A Viladecans, el motor v2.0 va sobreestimar el PSC +3,2 punts el 2019 i +8,5 el 2023 (les autonòmiques de 2021 l'havien disparat); el v1.0, +3,3 i +1,1. Informe complet: «Viladecans 2027 · Revisió del model estadístic» i _model/ al repositori.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Coeficients</h2><p className="q">β: part del canvi a les generals que arriba a les municipals. Ràtio: vot municipal / vot supramunicipal per a candidatures que es presenten per primer cop.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 520 }}>
          <thead><tr><th>Espai</th><th>β v{MODEL_VERSION}</th><th>Ràtio d'entrada</th><th>Es presenta el 2027</th></tr></thead>
          <tbody>{(Object.keys(DEFAULT_PARAMS.families) as (keyof typeof DEFAULT_PARAMS.families)[]).map((f) => { const p = DEFAULT_PARAMS.families[f]; return (
            <tr key={f}><td><span className="dot" style={{ background: color(f as FamilyId) }} />{FAMILIES[f as FamilyId].short}</td><td>{d2(p.beta)}</td><td>{d2(p.ratio)}</td><td>{p.runs ? 'Sí' : 'No'}</td></tr>); })}</tbody>
        </table></div>
        <p className="src">Oferta confirmada per l'equip (04/12/2026): PSC, PP, Comuns, Vox, ERC, Junts, Alhora, Aliança Catalana i altres. Aliança no té cap dada municipal a Viladecans: la seva estimació (ràtio × Parlament 2024, 1,4%) és la més feble.</p>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Participació i mobilització diferencial (v2.1)</h2><p className="q">Actives per defecte. Es poden canviar o desactivar al Scenario Lab.</p></div></header>
        <div className="prose">
          <p><b>Participació suposada:</b> {String(MOTOR.participacio_equip.minim).replace('.', ',')}–{String(MOTOR.participacio_equip.maxim).replace('.', ',')}% del cens (central {String(MOTOR.participacio_equip.central).replace('.', ',')}%), segons l'equip de dades i anàlisi de Think O'Clock. El model de participació T1, que només mira el 29N, en donava el {String(MOTOR.participacio.central).replace('.', ',')}%.</p>
          <p><b>Mobilització diferencial:</b> el vot socialista a les municipals és el més mobilitzat, de manera que si vota menys gent, el PSC pesa més. Ho hem mesurat amb els errors fora de mostra del model a 12 municipis (1995–2023): quan la participació municipal va quedar per sota del que esperava el model, el PSC va treure més vot del projectat. L'efecte és de {String(MOTOR.mobilitzacio.elasticitat).replace('.', ',')} punts de PSC per cada punt de participació (error típic {String(MOTOR.mobilitzacio.se).replace('.', ',')}; p = {String(MOTOR.mobilitzacio.p).replace('.', ',')}; {MOTOR.mobilitzacio.n} observacions).</p>
          <p>Amb una participació del {String(params.hypotheses.turnout).replace('.', ',')}%, això vol dir {String((params.hypotheses.turnoutEffect * (MOTOR.participacio.central - params.hypotheses.turnout)).toFixed(1)).replace('.', ',')} punts més per al PSC, presos proporcionalment de la resta. A la simulació, cada escenari sorteja una participació dins de la franja.</p>
          <p className="small mute">Prudència: l'efecte és més feble si es controla per l'any electoral ({String(MOTOR.mobilitzacio.efectes_fixos_any).replace('.', ',')}) i només amb el Baix Llobregat ({String(MOTOR.mobilitzacio.baix_llobregat).replace('.', ',')}); en cap dels dos casos és significatiu. A Viladecans, el PSC és més fort a les seccions on es vota menys.</p>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Hipòtesis de context de l'equip</h2><p className="q">No formen part del model i estan desactivades per defecte. Al Scenario Lab es poden activar totes alhora o una a una.</p></div></header>
        <div className="scroll"><table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Hipòtesi</th><th style={{ textAlign: 'left' }}>En què es basa</th><th style={{ textAlign: 'left' }}>Estat</th></tr></thead>
          <tbody>{H.map((h) => <tr key={h.id}><td style={{ textAlign: 'left', whiteSpace: 'normal' }}><b>{h.id}</b> · {h.nom}</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>{h.justificacio}</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>{h.estat}</td></tr>)}</tbody>
        </table></div>
      </section>

      <section className="block">
        <header><h2 className="sec">Simulació i incertesa</h2></header>
        <div className="prose">
          <p>{fmt(DEFAULT_SIM.n)} simulacions amb llavor configurable ({DEFAULT_SIM.seed}). Cada simulació pren el conjunt d'errors que el model va cometre en un municipi i una municipal del passat i l'aplica a l'estimació. Així es conserva com es mouen els partits entre ells i la mida real dels errors. Després es renormalitza i es torna a fer el repartiment amb la barrera del 5%.</p>
          <p>Els errors s'escalen amb la mida de cada candidatura. Factor d'escala calibrat ({String(DEFAULT_SIM.scale).replace('.', ',')}): a la validació, els intervals del 80% van contenir el resultat real en el 81% dels casos (regidors: 90%).</p>
          <p><b>Forquilla</b> = percentils 10 i 90 dels escenaris simulats. <b>Terminologia:</b> «percentatge d'escenaris simulats amb majoria absoluta», no una probabilitat de guanyar.</p>
          <p>Paràmetres actuals: escala {String(sim.scale).replace('.', ',')} · {fmt(sim.n)} simulacions · llavor {sim.seed}. Participació: {String(params.hypotheses.turnout).replace('.', ',')}% del cens ± {String(params.hypotheses.turnoutBand).replace('.', ',')} punts (equip de dades de TOC; el model T1 en donava el {String(MOTOR.participacio.central).replace('.', ',')}%, interval del 80%: {String(MOTOR.participacio.p10).replace('.', ',')}–{String(MOTOR.participacio.p90).replace('.', ',')}%).</p>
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
            <li>Només 5 cicles amb generals noves entre dues municipals; el trasvàs varia molt d'un cicle a l'altre.</li>
            <li>La pujada de participació del 29N (+13,5 punts) supera el màxim observat (+9,9).</li>
            <li>ERC i Podem van junts el 29N: es tracten com a bloc amb els Comuns.</li>
            <li>Els efectes de candidatura no es poden identificar amb aquestes dades (enquesta del GESOP pendent).</li>
            <li>La sèrie pròpia del PSC de Viladecans indica un trasvàs menor (0,06 ± 0,35), però no és distingible de la mitjana.</li>
          </ul>
        </section>
        <section className="block s6">
          <header><h2 className="sec">Versions del model</h2></header>
          <table className="tbl"><tbody>
            <tr><td><b>v2.1</b> · 04/12/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Participació per defecte de l'equip de dades (49–53%) i mobilització diferencial del PSC estimada amb dades (0,38 punts per punt de participació).</td></tr>
            <tr><td>v2.0 · 04/12/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Motor estimat i validat fora de mostra (12 municipis). Incertesa empírica calibrada. Hipòtesis de l'equip separades i desactivades per defecte. Aliança Catalana i Alhora a l'oferta.</td></tr>
            <tr><td>v1.0 · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>β fixes a mà (PSC 0,10). Efecte Olga +2. Podemos i CUP dins ERC. σ PSC 3,5 punts.</td></tr>
            <tr><td>v0 · 28/11/2026</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>Simulador inicial (pàgina única).</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 18 }}>Equivalències entre candidatures</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{EQUIVALENCES.map((q) => <li key={q.family} style={{ marginTop: 6 }}><b>{FAMILIES[q.family].short}:</b> {q.note}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
