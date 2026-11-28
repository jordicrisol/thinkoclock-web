import { useEffect, useRef, useState } from 'react';
import { FAMILIES, type FamilyId } from '../data/families';
import { useStore } from '../state/store';

export const nf = new Intl.NumberFormat('ca-ES');
export const fmt = (n: number) => nf.format(Math.round(n));
export const pct = (n: number, d = 1) => `${n.toFixed(d).replace('.', ',')}%`;
export const pts = (n: number, d = 1) => `${n.toFixed(d).replace('.', ',')}`;
export const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d).replace('.', ',')}`;
export const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);
export const dateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('ca-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');

export function useDark() {
  const theme = useStore((s) => s.theme);
  const [sys, setSys] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), f = () => setSys(m.matches);
    m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, []);
  return theme === 'dark' || (theme === 'auto' && sys);
}
export function useColor() {
  const dark = useDark();
  return (f: FamilyId | string) => { const x = FAMILIES[f as FamilyId]; return x ? (dark ? x.colorDark : x.color) : 'var(--mute)'; };
}
export const short = (f: string) => FAMILIES[f as FamilyId]?.short ?? f;

/** Amplada real d'un element (per dibuixar gràfics a la mida real). */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((e) => setW(Math.round(e[0].contentRect.width)));
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  return [ref, w];
}
