import { useSyncExternalStore } from 'react';
import { DEFAULT_PARAMS, type CandidateInput, type ModelParams } from '../engine/model';
import R29N from '../data/resultat29n.json';
import { DEFAULT_SIM, type SimParams } from '../engine/simulate';

export type InputStatus = 'empty' | 'demo' | 'provisional' | 'definitive';
export interface NightInput {
  census?: number; blank: number; null: number; scrutinized?: number;
  candidates: CandidateInput[]; status: InputStatus; updatedAt?: string; source?: string;
}
export interface LogEntry { at: string; status: InputStatus; scrutinized?: number; input: NightInput; note: string }
export interface State {
  v: number; rev: number; input: NightInput; params: ModelParams; sim: SimParams; log: LogEntry[];
  theme: 'auto' | 'light' | 'dark'; present: boolean;
  /** Empremta dels valors per defecte amb què es van desar els paràmetres. */
  pv?: string;
}

let uid = 0;
const id = () => `c${Date.now().toString(36)}${(uid++).toString(36)}`;

/** Plantilla de candidatures del 29N a Reus (circumscripció de Tarragona: Aliança Catalana i CUP no es presenten a les generals). */
export const TEMPLATE_29N = (): CandidateInput[] => [
  ['PSC', 'PSC'], ['PP', 'PP'], ['Vox', 'VOX'], ['Sumar / Frente Amplio', 'COM'], ['ERC + Podem', 'ERC'],
  ['Junts', 'JUN'], ['Alhora', 'ALT'], ['PACMA', 'ALT'], ['Altres', 'ALT'],
].map(([name, family]) => ({ id: id(), name, family: family as CandidateInput['family'], votes: 0 }));

/** Escenari de demostració FICTICI (no són resultats reals). */
export const DEMO_29N = (): NightInput => ({
  census: 75000, blank: 560, null: 560, scrutinized: 100, status: 'demo', updatedAt: new Date().toISOString(), source: 'Escenari de demostració fictici',
  candidates: ([[ 'PSC', 'PSC', 16000], ['PP', 'PP', 9000], ['Vox', 'VOX', 8500], ['Sumar / Frente Amplio', 'COM', 2600], ['ERC + Podem', 'ERC', 10500], ['Junts', 'JUN', 6000], ['Alhora', 'ALT', 400], ['PACMA', 'ALT', 450], ['Altres', 'ALT', 1200]] as const)
    .map(([name, family, votes]) => ({ id: id(), name, family, votes })),
});

const EMPTY = (): NightInput => ({ blank: 0, null: 0, candidates: TEMPLATE_29N(), status: 'empty' });
/** Resultat del 29N fixat a l'eina (escrutini del Ministeri al 100%): és l'entrada per defecte, sense dependre de cap lectura externa. */
export const RESULT_29N = (): NightInput => ({ ...(R29N as Omit<NightInput, 'candidates'>), candidates: R29N.candidates.map((c) => ({ id: id(), name: c.name, family: c.family as CandidateInput['family'], votes: c.votes })) });
const KEY = 'reus2027.v1';
/** Si canvien els valors per defecte del model, els paràmetres desats al navegador es descarten. */
const PV = JSON.stringify(DEFAULT_PARAMS);
const fresh = (): State => ({ v: 1, pv: PV, rev: 0, input: RESULT_29N(), params: structuredClone(DEFAULT_PARAMS), sim: { ...DEFAULT_SIM }, log: [], theme: 'auto', present: false });

function load(): State { const st = loadRaw(); if (!hasData(st.input) || st.input.status === 'demo') st.input = RESULT_29N(); return st; }
function loadRaw(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1 && s.input && s.params && s.pv !== PV) return { ...fresh(), input: s.input, log: s.log ?? [], theme: s.theme ?? 'auto', rev: s.rev ?? 0 };
    if (s && s.v === 1 && s.input && s.params) return { ...fresh(), ...s, params: { families: { ...DEFAULT_PARAMS.families, ...s.params.families }, hypotheses: { ...DEFAULT_PARAMS.hypotheses, ...s.params.hypotheses } }, present: false };
  } catch { /* emmagatzematge no disponible */ }
  return fresh();
}

let state: State = load();
const subs = new Set<() => void>();
export function getState() { return state; }
export function setState(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, present: false })); } catch { /* ignora */ }
  subs.forEach((f) => f());
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
}

export function hasData(i: NightInput) { return i.status !== 'empty' && i.candidates.some((c) => c.votes > 0); }

/** Desa una còpia al registre d'actualitzacions (màx. 40). */
export function commitLog(note: string) {
  setState((s) => ({ ...s, log: [{ at: new Date().toISOString(), status: s.input.status, scrutinized: s.input.scrutinized, input: structuredClone(s.input), note }, ...s.log].slice(0, 40) }));
}
export const actions = {
  setInput(fn: (i: NightInput) => NightInput) { setState((s) => ({ ...s, input: { ...fn(s.input), updatedAt: new Date().toISOString() } })); },
  replaceInput(i: NightInput, note: string) { setState((s) => ({ ...s, rev: s.rev + 1, input: { ...i, updatedAt: new Date().toISOString() } })); commitLog(note); },
  clear() { setState((s) => ({ ...s, rev: s.rev + 1, input: EMPTY() })); },
  setParams(p: ModelParams) { setState((s) => ({ ...s, params: p })); },
  resetParams() { setState((s) => ({ ...s, params: structuredClone(DEFAULT_PARAMS), sim: { ...DEFAULT_SIM } })); },
  setSim(sp: SimParams) { setState((s) => ({ ...s, sim: sp })); },
  setTheme(t: State['theme']) { setState((s) => ({ ...s, theme: t })); },
  setPresent(p: boolean) { setState((s) => ({ ...s, present: p })); },
  newCandidate(): CandidateInput { return { id: id(), name: 'Nova candidatura', family: 'ALT', votes: 0 }; },
};
