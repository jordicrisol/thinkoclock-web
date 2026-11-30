// Motor de projecció de cada simulador (codi del repositori, paràmetres per defecte del model).
// Només s'hi passen resultats públics del 29N; cap dada privada (carpetes private/) no entra al panell.
import * as BdlM from '../../../_badalona/src/engine/model';
import * as BdlE from '../../../_badalona/src/data/elections';
import * as BdlF from '../../../_badalona/src/data/families';
import * as RosM from '../../../_roses/src/engine/model';
import * as RosE from '../../../_roses/src/data/elections';
import * as RosF from '../../../_roses/src/data/families';
import * as ManM from '../../../_manresa/src/engine/model';
import * as ManE from '../../../_manresa/src/data/elections';
import * as ManF from '../../../_manresa/src/data/families';
import * as VilM from '../../../_viladecans2027/src/engine/model';
import * as VilE from '../../../_viladecans2027/src/data/elections';
import * as VilF from '../../../_viladecans2027/src/data/families';
import * as GraM from '../../../_granollers2027/src/engine/model';
import * as GraE from '../../../_granollers2027/src/data/elections';
import * as GraF from '../../../_granollers2027/src/data/families';
import * as ReuM from '../../../_reus2027/src/engine/model';
import * as ReuE from '../../../_reus2027/src/data/elections';
import * as ReuF from '../../../_reus2027/src/data/families';
import * as MolM from '../../../_mollet2027/src/engine/model';
import * as MolE from '../../../_mollet2027/src/data/elections';
import * as MolF from '../../../_mollet2027/src/data/families';
import * as LleM from '../../../_lleida2027/src/engine/model';
import * as LleE from '../../../_lleida2027/src/data/elections';
import * as LleF from '../../../_lleida2027/src/data/families';

export interface Fam { id: string; short: string; name: string; color: string }
export interface Motor {
  project(input: { census?: number; blank: number; null: number; candidates: { id: string; name: string; family: string; votes: number }[] }): { seats: Record<string, number>; shares: Record<string, number> };
  g23: { census?: number; voters?: number; null?: number; blank?: number; shares: Record<string, number>; votes: Record<string, number> };
  families: Record<string, Fam>;
  seatOrder: string[];
  focus: string;
}
function mk(M: any, E: any, F: any): Motor {
  const g = E.byId('G2023');
  return {
    project: (i) => { const p = M.project(i, M.DEFAULT_PARAMS); return { seats: p.seats, shares: p.shares }; },
    g23: { census: g.census, voters: g.voters, null: g.null, blank: g.blank, shares: E.familyShares(g), votes: E.familyVotes(g) },
    families: F.FAMILIES, seatOrder: F.SEAT_ORDER, focus: F.FOCUS,
  };
}
export const MOTORS: Record<string, Motor> = {
  badalona: mk(BdlM, BdlE, BdlF), roses: mk(RosM, RosE, RosF), manresa: mk(ManM, ManE, ManF),
  viladecans: mk(VilM, VilE, VilF), granollers: mk(GraM, GraE, GraF), reus: mk(ReuM, ReuE, ReuF), mollet: mk(MolM, MolE, MolF), lleida: mk(LleM, LleE, LleF),
};
