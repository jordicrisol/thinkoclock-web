import { useMemo } from 'react';
import { useStore, hasData } from './store';
import { project, gapToSeats, leadOverSecond, inputFromElection, type GeneralInput } from '../engine/model';
import { simulate } from '../engine/simulate';
import { byId, familyShares, familySeats, validVotes } from '../data/elections';
import { FOCUS } from '../data/families';

const REF = inputFromElection('G2023');
const M23 = byId('M2023');
export const M23_SHARES = familyShares(M23) as Record<string, number>;
export const M23_BLANK = (100 * (M23.blank ?? 0)) / validVotes(M23);
export const M23_SEATS = familySeats(M23) as Record<string, number>;
export const M23_LEAD = leadOverSecond(M23_SHARES);

/** Tot el que necessiten les vistes, calculat una sola vegada per estat. Cap càlcul electoral dins dels components. */
export function useComputed() {
  const input = useStore((s) => s.input), params = useStore((s) => s.params), sp = useStore((s) => s.sim);
  return useMemo(() => {
    const live = hasData(input);
    const gi: GeneralInput = live ? input : REF;
    const proj = project(gi, params);
    const sim = simulate(gi, params, sp);
    const lead = leadOverSecond(proj.shares);
    const seats = proj.seats[FOCUS] ?? 0;
    /** Punts que calen per al regidor següent d'ERC (o que sobren per no perdre l'actual). */
    const gapNext = gapToSeats(proj.shares, proj.blank, seats + 1);
    const gapKeep = gapToSeats(proj.shares, proj.blank, seats);
    const refProj = project(REF, params);
    const refSim = live ? simulate(REF, params, sp) : sim;
    return { live, input: gi, proj, sim, lead, gapNext, gapKeep, refProj, refSim };
  }, [input, params, sp]);
}
export type Computed = ReturnType<typeof useComputed>;
