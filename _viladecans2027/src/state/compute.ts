import { useMemo } from 'react';
import { useStore, hasData } from './store';
import { project, gapToMajority, inputFromElection, type GeneralInput } from '../engine/model';
import { simulate } from '../engine/simulate';
import { byId, familyShares, validVotes } from '../data/elections';

const REF = inputFromElection('G2023');
const M23 = byId('M2023');
export const M23_SHARES = familyShares(M23) as Record<string, number>;
export const M23_BLANK = (100 * (M23.blank ?? 0)) / validVotes(M23);
export const M23_SEATS: Record<string, number> = { PSC: 12, ERC: 5, PP: 3, VOX: 3, COM: 2 };

/** Tot el que necessiten les vistes, calculat una sola vegada per estat. Cap càlcul electoral dins dels components. */
export function useComputed() {
  const input = useStore((s) => s.input), params = useStore((s) => s.params), sp = useStore((s) => s.sim);
  return useMemo(() => {
    const live = hasData(input);
    const gi: GeneralInput = live ? input : REF;
    const proj = project(gi, params);
    const sim = simulate(gi, params, sp);
    const gap = gapToMajority(proj.shares, proj.blank);
    const refProj = project(REF, params);
    const refGap = gapToMajority(refProj.shares, refProj.blank);
    const refSim = live ? simulate(REF, params, sp) : sim;
    const m23Gap = gapToMajority(M23_SHARES, M23_BLANK);
    return { live, input: gi, proj, sim, gap, refProj, refGap, refSim, m23Gap };
  }, [input, params, sp]);
}
export type Computed = ReturnType<typeof useComputed>;
