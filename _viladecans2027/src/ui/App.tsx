import { useEffect, useState } from 'react';
import { useStore, actions, hasData } from '../state/store';
import { MODEL_VERSION } from '../engine/model';
import { useDark, dateTime } from './format';
import { Overview } from './pages/Overview';
import { Night } from './pages/Night';
import { Trends } from './pages/Trends';
import { Lab } from './pages/Lab';
import { Geography } from './pages/Geography';
import { Method } from './pages/Method';
import { Profiles } from './pages/Profiles';

const PAGES = [
  { id: 'overview', n: '01', label: 'Overview', C: Overview },
  { id: 'trends', n: '02', label: 'Trends', C: Trends },
  { id: 'lab', n: '03', label: 'Scenario Lab', C: Lab },
  { id: 'geography', n: '04', label: 'Geography', C: Geography },
  { id: 'profiles', n: '05', label: 'Profiles', C: Profiles },
  { id: 'night', n: '06', label: 'Election Night', C: Night },
  { id: 'method', n: '07', label: 'Methodology', C: Method },
] as const;
type PageId = (typeof PAGES)[number]['id'];

function useRoute(): PageId {
  const read = () => (PAGES.find((p) => `#${p.id}` === location.hash)?.id ?? 'overview') as PageId;
  const [r, setR] = useState<PageId>(read);
  useEffect(() => { const f = () => { setR(read()); window.scrollTo({ top: 0 }); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

export const STATUS_LABEL = { empty: 'Sense dades del 29N', demo: 'Escenari de demostració (fictici)', provisional: 'Dades provisionals', definitive: 'Dades definitives' } as const;

export function StatusBar() {
  const input = useStore((s) => s.input);
  const live = hasData(input);
  return (
    <div className="status" role="status">
      <span className={`badge b-${input.status}`}>{STATUS_LABEL[input.status]}</span>
      {live && input.scrutinized != null && <span>Escrutat: <b className="num">{String(input.scrutinized).replace('.', ',')}%</b></span>}
      {live && <span>Actualitzat: {dateTime(input.updatedAt)}</span>}
      {!live && <span>Es mostra la referència: <b>generals 23J 2023</b> traduïdes a municipals.</span>}
      <span className="badge b-est">Resultat estimat · model exploratori v{MODEL_VERSION}</span>
      <a className="ctrl small" href="#night" style={{ marginLeft: 'auto' }}>{live ? 'Editar dades' : 'Introduir resultats del 29N'} →</a>
    </div>
  );
}

export function App() {
  const route = useRoute();
  const dark = useDark();
  const theme = useStore((s) => s.theme);
  const present = useStore((s) => s.present);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => { document.body.classList.toggle('present', present); }, [present]);
  const Page = PAGES.find((p) => p.id === route)!.C;
  const nextTheme = theme === 'auto' ? (dark ? 'light' : 'dark') : theme === 'dark' ? 'light' : 'dark';
  const startPresent = () => {
    actions.setPresent(true);
    document.documentElement.requestFullscreen?.().catch(() => { /* l'entorn no ho permet: es manté la vista neta */ });
  };
  const stopPresent = () => { actions.setPresent(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  useEffect(() => { const f = () => { if (!document.fullscreenElement && present) actions.setPresent(false); }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, [present]);
  return (
    <>
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#overview"><b>VILADECANS 2027</b><span>Electoral Intelligence</span></a>
          <nav className="nav" aria-label="Espais del producte">
            {PAGES.map((p) => <a key={p.id} href={`#${p.id}`} aria-current={route === p.id ? 'page' : undefined}><i>{p.n}</i>{p.label}</a>)}
          </nav>
          <div className="tools">
            <button className="icon" onClick={startPresent} title="Mode presentació">Presentar</button>
            <button className="icon" onClick={() => actions.setTheme(nextTheme)} aria-label={`Canviar a mode ${nextTheme === 'dark' ? 'fosc' : 'clar'}`}>{dark ? 'Clar' : 'Fosc'}</button>
          </div>
        </div>
      </header>
      {present && <button className="btn solid exitp" onClick={stopPresent}>Sortir de la presentació</button>}
      <main className="wrap">
        <StatusBar />
        <div className="page" key={route}><Page /></div>
      </main>
      <footer className="ft">
        <div className="wrap">
          <span><span className="logo"><b>THINK</b><i /><span>O'CLOCK</span></span> &nbsp;A Think O'Clock product</span>
          <span>Eina d'escenaris. No és una enquesta ni un resultat oficial. Model exploratori v{MODEL_VERSION}.</span>
        </div>
      </footer>
    </>
  );
}
