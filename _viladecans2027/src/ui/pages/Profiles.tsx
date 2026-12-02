import { useMemo, useState } from 'react';
import { SECTIONS } from '../../data/elections';
import { useColor, fmt, pct, signed } from '../format';
import { SectionMap, type MapValue } from '../charts/SectionMap';

// Dades internes (estimacions per perfil i lectura estratègica): només existeixen en local, a private/, fora del repositori.
// Si no hi són en compilar, la pàgina ho diu i no mostra res més.
type Cat = 'PSC' | 'PP' | 'ERC' | 'Comuns' | 'Vox' | 'Junts' | 'Altres';
type Group = { n: number; Abst: number } & Record<Cat, number> & Record<`n${Cat | 'Abst'}`, number>;
interface Sec { s: string; unit: string | null; unit_members: string[] | null; dPSC: number; dPP: number; dVox: number; dPart: number; bossa: number; renda: number; p65: number; p1844: number; pSup: number; tipus: string; tipusZ: number; grups: Record<string, Group> }
interface Mun { grup: string; n: number; Abst: number; Abst_m: number; [k: string]: number | string }
interface Doc { versio: string; font: string; seccions: Sec[]; municipi: Mun[]; tipologia: { id: string; color: string; text: string }[]; lectura: string[] }
const PRIV = import.meta.glob('../../../private/perfils-29n.json', { eager: true, import: 'default' }) as Record<string, Doc>;
const DOC: Doc | null = Object.values(PRIV)[0] ?? null;

const CATS: Cat[] = ['PSC', 'PP', 'ERC', 'Comuns', 'Vox', 'Junts', 'Altres'];
const FAM: Record<string, string> = { PSC: 'PSC', PP: 'PP', ERC: 'ERC', Comuns: 'COM', Vox: 'VOX', Junts: 'JUN', Altres: 'ALT' };
const GROUPS = ['18-44 anys', '45-64 anys', '65+ anys', 'Homes 18-44', 'Dones 18-44', 'Dones 65+', 'Dones', 'Homes', 'Estudis bàsics', 'Estudis mitjans', 'Estudis superiors', 'Renda baixa', 'Renda mitjana', 'Renda alta'];
const BREAKS = new Set(['18-44 anys', 'Dones', 'Estudis bàsics', 'Renda baixa', 'Homes 18-44']);
const turnout26 = (s: string) => { const r = SECTIONS.G2026[s]; return r ? (100 * r.voters) / r.census : null; };

type Metric = 'perfil' | 'nAbstJ' | 'nVoxRB' | 'nEsq' | 'nPSC65' | 'dPSC' | 'dPP' | 'dVox' | 'bossa' | 'renda' | 'p65' | 'p1844' | 'pSup' | 'tipus';
const METRICS: { id: Metric; label: string; group: string }[] = [
  { id: 'perfil', label: 'Vot estimat d’un perfil', group: 'Estimació per perfil' },
  { id: 'nAbstJ', label: 'Joves (18-44) que no van votar', group: 'Objectius (persones)' },
  { id: 'nVoxRB', label: 'Votants de Vox amb renda baixa', group: 'Objectius (persones)' },
  { id: 'nEsq', label: 'Votants d’ERC i Comuns', group: 'Objectius (persones)' },
  { id: 'nPSC65', label: 'Votants del PSC de 65 anys o més', group: 'Objectius (persones)' },
  { id: 'dPSC', label: 'PSC: pèrdua respecte al 23J', group: 'Canvi' },
  { id: 'dPP', label: 'PP: creixement respecte al 23J', group: 'Canvi' },
  { id: 'dVox', label: 'Vox: creixement respecte al 23J', group: 'Canvi' },
  { id: 'bossa', label: 'Bossa: vots PSC 29N − municipals 2023', group: 'Canvi' },
  { id: 'renda', label: 'Renda neta per llar', group: 'Perfil de la secció' },
  { id: 'p65', label: 'Electors de 65 anys o més', group: 'Perfil de la secció' },
  { id: 'p1844', label: 'Electors de 18 a 44 anys', group: 'Perfil de la secció' },
  { id: 'pSup', label: 'Estudis superiors', group: 'Perfil de la secció' },
  { id: 'tipus', label: 'Tipologia estratègica', group: 'Síntesi' },
];
const NOTES: Record<Metric, string> = {
  perfil: 'Percentatge estimat del perfil i el partit triats, sobre el vot emès del perfil (l’abstenció, sobre el seu cens).',
  nAbstJ: 'On hi ha més joves que no van votar el 29N. És el mapa de la mobilització.',
  nVoxRB: 'On es concentren els votants de Vox de renda baixa: vot treballador en disputa.',
  nEsq: 'On és la reserva de vot d’esquerra que l’alcaldessa pot atreure a les municipals.',
  nPSC65: 'La base socialista gran: cal mantenir-la mobilitzada.',
  dPSC: 'Com més fosc, més punts perd el PSC respecte a les generals del 23J.',
  dPP: 'On creix més el PP respecte al 23J.',
  dVox: 'On creix més Vox respecte al 23J.',
  bossa: 'Vots del PSC al 29N menys vots del PSC a les municipals de 2023: gent que vota PSC a l’Estat però no a l’Ajuntament.',
  renda: 'Renda neta mitjana per llar (INE, 2024).',
  p65: 'Pes estimat dels majors de 65 anys entre els adults.',
  p1844: 'Pes estimat dels adults de 18 a 44 anys.',
  pSup: 'Població amb estudis superiors (cens 2021).',
  tipus: 'Cada secció rep el tret on més s’allunya de la mitjana de Viladecans.',
};

function Missing() {
  return (
    <>
      <p className="eb">05 · VOTER PROFILES</p>
      <section className="block"><h2 className="sec">Vot per perfils</h2>
        <p className="callout" style={{ marginTop: 14 }}>Aquest apartat fa servir dades internes que no són al repositori públic i no s’han inclòs en aquesta compilació. Cal compilar la pàgina en local amb el fitxer <span className="code">private/perfils-29n.json</span>.</p>
      </section>
    </>
  );
}

function ProfileTable({ d }: { d: Doc }) {
  const color = useColor();
  const cols: (Cat | 'Abst')[] = [...CATS, 'Abst'];
  return (
    <div className="scroll">
      <table className="tbl" style={{ minWidth: 820 }}>
        <thead><tr><th>Perfil</th><th>Electors</th>{cols.map((c) => <th key={c}>{c === 'Abst' ? 'Abstenció' : c}</th>)}</tr></thead>
        <tbody>{d.municipi.map((r) => (
          <tr key={r.grup} className={r.grup === 'Total' ? 'hl' : ''} style={BREAKS.has(r.grup) ? { borderTop: '2px solid var(--line)' } : undefined}>
            <td>{r.grup}</td><td>{fmt(r.n)}</td>
            {cols.map((c) => {
              const v = r[c] as number, m = r[`${c}_m`] as number;
              const col = c === 'Abst' ? 'var(--ink2)' : color(FAM[c]);
              return <td key={c} style={{ background: `color-mix(in srgb, ${col} ${Math.round(Math.min(55, v * 0.9))}%, transparent)` }}>
                {pct(v)}{r.grup !== 'Total' && m > 0 && <small className="mute" style={{ display: 'block', fontSize: 11 }}>± {m.toFixed(1).replace('.', ',')}</small>}
              </td>;
            })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function MapBlock({ d }: { d: Doc }) {
  const color = useColor();
  const [m, setM] = useState<Metric>('perfil');
  const [g, setG] = useState('Homes 18-44');
  const [p, setP] = useState<Cat | 'Abst'>('Vox');
  const tcol = Object.fromEntries(d.tipologia.map((t) => [t.id, t.color]));
  const unitNote = (s: Sec) => (s.unit_members ? ` · comparat com a unitat ${s.unit_members.join(' + ')} (seccions redibuixades el 2026)` : '');
  const { values, legend, col, reverse } = useMemo(() => {
    const val = (s: Sec): [number | null, string, string?] => {
      const G = s.grups;
      switch (m) {
        case 'perfil': { const x = G[g]; const v = p === 'Abst' ? x.Abst : x[p]; return [v, `${p === 'Abst' ? 'Abstenció' : p} · ${g}: ${pct(v)}`, `${fmt(x.n)} electors del perfil · ${fmt(p === 'Abst' ? x.nAbst : x[`n${p}`])} persones`]; }
        case 'nAbstJ': return [G['18-44 anys'].nAbst, `${fmt(G['18-44 anys'].nAbst)} joves no van votar`, `abstenció jove estimada ${pct(G['18-44 anys'].Abst)}`];
        case 'nVoxRB': return [G['Renda baixa'].nVox, `${fmt(G['Renda baixa'].nVox)} votants de Vox de renda baixa`, `Vox entre les rendes baixes: ${pct(G['Renda baixa'].Vox)}`];
        case 'nEsq': return [G.Total.nERC + G.Total.nComuns, `${fmt(G.Total.nERC + G.Total.nComuns)} votants d’ERC i Comuns`, `ERC ${fmt(G.Total.nERC)} · Comuns ${fmt(G.Total.nComuns)}`];
        case 'nPSC65': return [G['65+ anys'].nPSC, `${fmt(G['65+ anys'].nPSC)} votants del PSC de 65+`, `PSC entre els majors de 65: ${pct(G['65+ anys'].PSC)}`];
        case 'dPSC': return [s.dPSC, `PSC ${signed(s.dPSC)} punts vs 23J`, unitNote(s).slice(3) || undefined];
        case 'dPP': return [s.dPP, `PP ${signed(s.dPP)} punts vs 23J`, unitNote(s).slice(3) || undefined];
        case 'dVox': return [s.dVox, `Vox ${signed(s.dVox)} punts vs 23J`, unitNote(s).slice(3) || undefined];
        case 'bossa': return [s.bossa, `Bossa: ${fmt(s.bossa)} vots`, s.unit_members ? `repartida dins de la unitat ${s.unit_members.join(' + ')} segons el vot del PSC al 29N` : undefined];
        case 'renda': return [s.renda, `${fmt(s.renda)} € per llar`];
        case 'p65': return [s.p65, `65+: ${pct(s.p65)} dels adults`];
        case 'p1844': return [s.p1844, `18-44: ${pct(s.p1844)} dels adults`];
        case 'pSup': return [s.pSup, `Estudis superiors: ${pct(s.pSup)}`];
        case 'tipus': return [s.tipusZ, s.tipus];
      }
    };
    const values = Object.fromEntries(d.seccions.map((s): [string, MapValue] => {
      const [v, label, detail] = val(s);
      const t = turnout26(s.s);
      return [s.s, { v, label, detail: [detail, t != null ? `participació 29N ${pct(t)}` : null, `tipus: ${s.tipus}`].filter(Boolean).join(' · '), c: m === 'tipus' ? tcol[s.tipus] : undefined }];
    }));
    const famOf: Partial<Record<Metric, string>> = { nVoxRB: 'VOX', nEsq: 'ERC', nPSC65: 'PSC', dPSC: 'PSC', dPP: 'PP', dVox: 'VOX', bossa: 'PSC' };
    const col = m === 'perfil' ? (p === 'Abst' ? 'var(--ink)' : color(FAM[p])) : famOf[m] ? color(famOf[m]!) : 'var(--brand)';
    const legend = m === 'perfil' ? `% ${p === 'Abst' ? 'abstenció' : p} · ${g}` : METRICS.find((x) => x.id === m)!.label;
    return { values, legend, col, reverse: m === 'dPSC' };
  }, [m, g, p, d, color]);
  const rank = useMemo(() => d.seccions.map((s) => ({ s: s.s, v: values[s.s].v ?? 0, label: values[s.s].label }))
    .sort((a, b) => (reverse ? a.v - b.v : b.v - a.v)).slice(0, 10), [values, reverse, d]);
  const groups = [...new Set(METRICS.map((x) => x.group))];
  return (
    <section className="block">
      <header><div><h2 className="sec">Mapa per secció censal</h2><p className="q">{NOTES[m]}</p></div>
        <div className="btns" style={{ alignItems: 'end' }}>
          <div className="field"><label htmlFor="pf-m">Indicador</label>
            <select id="pf-m" className="in" value={m} onChange={(e) => setM(e.target.value as Metric)}>
              {groups.map((gr) => <optgroup key={gr} label={gr}>{METRICS.filter((x) => x.group === gr).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</optgroup>)}
            </select></div>
          {m === 'perfil' && <>
            <div className="field"><label htmlFor="pf-g">Perfil</label>
              <select id="pf-g" className="in" value={g} onChange={(e) => setG(e.target.value)}>{GROUPS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label htmlFor="pf-p">Partit</label>
              <select id="pf-p" className="in" value={p} onChange={(e) => setP(e.target.value as Cat | 'Abst')}>{[...CATS.filter((c) => c !== 'Altres'), 'Abst'].map((x) => <option key={x} value={x}>{x === 'Abst' ? 'Abstenció' : x}</option>)}</select></div>
          </>}
        </div></header>
      <div className="row">
        <div className="s8"><SectionMap values={values} color={col} legend={legend} reverse={reverse} year={2026} categories={m === 'tipus' ? d.tipologia.map((t) => ({ label: t.id, color: t.color })) : undefined} /></div>
        <div className="s4">
          <h3 style={{ marginBottom: 8 }}>{reverse ? 'On més perd' : 'Les 10 seccions amb el valor més alt'}</h3>
          <table className="tbl"><tbody>{rank.map((r, i) => <tr key={r.s}><td className="num"><span className="mute xs" style={{ marginRight: 8 }}>{i + 1}</span>{r.s}</td><td style={{ whiteSpace: 'normal' }}>{r.label}</td></tr>)}</tbody></table>
        </div>
      </div>
      <p className="src">Seccionat INE de 2026 (49 seccions). Les seccions 01-014 i 01-019, i 01-018, 01-020 i 02-028, es van redibuixar el 2026: els canvis respecte al 2023 s’hi calculen per al conjunt de cada grup. Estimacions per perfil: model, no vot observat (vegeu el mètode a sota).</p>
    </section>
  );
}

function Typology({ d }: { d: Doc }) {
  const rows = d.tipologia.map((t) => {
    const ss = d.seccions.filter((s) => s.tipus === t.id);
    const cens = ss.reduce((a, s) => a + (SECTIONS.G2026[s.s]?.census ?? 0), 0);
    const psc = ss.reduce((a, s) => { const r = SECTIONS.G2026[s.s]; return a + (r ? r.votes.PSC ?? 0 : 0); }, 0);
    const valid = ss.reduce((a, s) => { const r = SECTIONS.G2026[s.s]; return a + (r ? r.voters - r.null : 0); }, 0);
    return { ...t, n: ss.length, cens, psc: valid ? (100 * psc) / valid : 0, list: ss.map((s) => s.s).sort().join(', ') };
  });
  return (
    <section className="block">
      <header><div><h2 className="sec">Tipologia estratègica</h2><p className="q">Cada secció rep el tret on més s’allunya de la mitjana de Viladecans al 29N: PSC, PP, Vox, ERC + Comuns o abstenció. Serveix per ordenar el treball de camp, no és un veredicte.</p></div></header>
      <div className="row">{rows.map((t) => (
        <div key={t.id} className="s4" style={{ borderTop: `3px solid ${t.color}`, paddingTop: 10 }}>
          <h3>{t.id}</h3>
          <p className="xs mute" style={{ margin: '2px 0 8px' }}>{t.n} seccions · {fmt(t.cens)} electors · PSC {pct(t.psc)}</p>
          <p className="small">{t.text}</p>
          <p className="xs mute" style={{ marginTop: 8 }}>{t.list}</p>
        </div>
      ))}</div>
    </section>
  );
}

export function Profiles() {
  if (!DOC) return <Missing />;
  const d = DOC;
  const M = Object.fromEntries(d.municipi.map((r) => [r.grup, r]));
  const v = (g: string, c: string) => M[g][c] as number;
  const sum = (g: string, c: string) => d.seccions.reduce((a, s) => a + (s.grups[g][`n${c}` as keyof Group] as number), 0);
  return (
    <>
      <p className="eb">05 · VOTER PROFILES · GENERALS 29N</p>
      <section className="hero" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
        <div>
          <p className="lead" style={{ maxWidth: '46ch' }}>El PSC guanya gràcies a la gent gran: el vota el {pct(v('65+ anys', 'PSC'), 0)} dels majors de 65 anys, però només el {pct(v('18-44 anys', 'PSC'), 0)} dels menors de 45.</p>
          <div className="kpis k4">
            <div><b>{pct(v('Homes 18-44', 'Vox'), 0)}</b><span>Vox entre els homes de 18 a 44 anys (PSC: {pct(v('Homes 18-44', 'PSC'), 0)})</span></div>
            <div><b>{pct(v('Renda baixa', 'Abst'), 0)}</b><span>abstenció de les rendes baixes (alta: {pct(v('Renda alta', 'Abst'), 0)})</span></div>
            <div><b>{fmt(Math.round(sum('18-44 anys', 'Abst') / 100) * 100)}</b><span>joves de 18 a 44 anys que no van votar</span></div>
            <div><b>{fmt(Math.round((sum('Total', 'ERC') + sum('Total', 'Comuns')) / 100) * 100)}</b><span>votants d’ERC i Comuns: la reserva per a les municipals</span></div>
          </div>
        </div>
      </section>

      <section className="block">
        <header><div><h2 className="sec">Qui ha votat què</h2><p className="q">Vot estimat de cada perfil a Viladecans al 29N, sobre el vot emès (el blanc i el nul són a «Altres»). L’abstenció és sobre el cens del perfil. El número petit és el marge d’error de mostreig de l’enquesta (95%).</p></div></header>
        <ProfileTable d={d} />
        <p className="src">Edat, sexe, estudis i renda de l’elector. Renda en terços de la distribució catalana d’ingressos de la llar.</p>
      </section>

      <MapBlock d={d} />
      <Typology d={d} />

      <section className="block">
        <header><h2 className="sec">Lectura per a la campanya</h2></header>
        <ul className="summary" style={{ paddingLeft: 18 }}>{d.lectura.map((t, i) => <li key={i} style={{ marginBottom: 8 }}>{t}</li>)}</ul>
      </section>

      <section className="block">
        <header><h2 className="sec">Com s’ha fet</h2></header>
        <div className="prose small">
          <p><b>Enquesta.</b> 4.000 entrevistes dels baròmetres del CEO de 2026 (onades de maig-juny i setembre-octubre), amb la intenció de vot al Congrés. Podemos es compta amb ERC perquè anaven en coalició. La CUP, Aliança Catalana, el blanc i el nul van a «Altres». Els òmnibus del CEO no s’han fet servir: només pregunten el record de vot al Parlament.</p>
          <p><b>Model.</b> Regressió logística multinomial (sexe, edat, estudis, renda, lloc de naixement i zona) aplicada a 162 perfils. La composició de cada secció surt de l’INE (Atlas de Distribució de Renda de les Llars 2024 i Cens 2021), traslladada al seccionat de 2026 per superfície ponderada per població i ajustada per rànquing iteratiu. Després, cada secció es calibra perquè sumi exactament el recompte real del 29N, abstenció inclosa.</p>
          <p><b>Límits.</b> No és el vot observat de cap persona. Els patrons per edat, estudis i renda vénen de l’enquesta (Catalunya i àrea metropolitana); les diferències entre seccions, del perfil i del resultat de cada secció. Els marges només recullen l’error de mostreig, no el del model. Les proporcions d’edat i estudis per secció són aproximacions.</p>
          <p className="xs mute">{d.font} Versió de les dades: {d.versio}.</p>
        </div>
      </section>
    </>
  );
}
