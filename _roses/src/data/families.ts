// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `EQUIVALENCES` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'ERC' | 'JUN' | 'PSC' | 'CUP' | 'LLI' | 'GDP' | 'AC' | 'VOX' | 'PP' | 'COM' | 'CS' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  ERC: { id: 'ERC', name: 'ERC - SOM Roses', short: 'ERC-SOM', color: '#e8850c', colorDark: '#ffa94d' },
  JUN: { id: 'JUN', name: 'Junts per Roses i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  PSC: { id: 'PSC', name: 'PSC', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  CUP: { id: 'CUP', name: 'CUP', short: 'CUP', color: '#b8a200', colorDark: '#e6d03a' },
  LLI: { id: 'LLI', name: 'Lliures per Roses - Ara Pacte Local', short: 'Lliures', color: '#a3346f', colorDark: '#e27bb3' },
  GDP: { id: 'GDP', name: 'Gent del Poble de Roses', short: 'GDPR', color: '#7d3b2a', colorDark: '#d08a72' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  COM: { id: 'COM', name: 'Comuns i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  LOC: { id: 'LOC', name: 'Altres llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des d'ERC - SOM Roses (Joan Plana). */
export const FOCUS: FamilyId = 'ERC';
/** Principal adversari per l'alcaldia: PSC (Josep Maria Martínez), segona força el 2023 a 121 vots. */
export const RIVAL: FamilyId = 'PSC';

/**
 * Mida del ple. Roses va passar dels 20.000 habitants al padró de l'1 de gener de 2025 (INE: 20.365),
 * i per a les municipals de 2027 li corresponen 21 regidors (LOREG art. 179: de 20.001 a 50.000), si la xifra
 * oficial de l'1 de gener de 2026 també els supera. Els plens de 2015, 2019 i 2023 van ser de 17 (2011: 21).
 */
export const SEATS = 21;
export const MAJ = 11;
export const SEATS_2023 = 17;

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'GDP', 'ALT', 'LLI', 'JUN', 'CS', 'PP', 'AC', 'VOX'];

/** Majories de referència (11 de 21). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'gov', label: 'Pacte actual sense GDPR (PSC + Junts)', members: ['PSC', 'JUN'], note: "Pacte de govern 2023-2027 (PSC 4 + Junts 3 + Gent del Poble 2 = 9 de 17). Gent del Poble no es presenta el 2027.", withFocus: false },
  { id: 'gov3', label: 'PSC + Junts + Lliures', members: ['PSC', 'JUN', 'LLI'], note: 'Ampliació del pacte actual amb Lliures per Roses.', withFocus: false },
  { id: 'erc-jun', label: 'ERC + Junts', members: ['ERC', 'JUN'], note: 'Base del govern 2019-2023 (amb Gent del Poble i Lliures).', withFocus: true },
  { id: 'erc-jun-lli', label: 'ERC + Junts + Lliures', members: ['ERC', 'JUN', 'LLI'], note: 'Govern 2019-2023 sense Gent del Poble.', withFocus: true },
  { id: 'erc-psc', label: 'ERC + PSC', members: ['ERC', 'PSC'], note: 'Les dues primeres forces del 2023.', withFocus: true },
  { id: 'right', label: 'Junts + Lliures + PP + Vox + AC', members: ['JUN', 'LLI', 'PP', 'VOX', 'AC'], note: "Suma del centre-dreta i la dreta sense ERC ni PSC: majoria alternativa teòrica.", withFocus: false },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'ERC', note: "Municipals 2015 i 2019: ERC - Acord Municipal. Municipals 2023: ERC - SOM - Acord Municipal (Joan Plana, alcalde 2021-2023; cap de llista el 2019 i el 2023). Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023). Generals 2026: ERC concorre amb Podem dins la mateixa llista." },
  { family: 'JUN', note: "Municipals 2015: CiU. Municipals 2019: Junts per Roses (sigles JxCAT - JUNTS). Municipals 2023: Junts per Roses - Compromís Municipal (CM, Sílvia Ripoll, alcaldessa des del 13/6/2026). Generals 2015: Democràcia i Llibertat (Unió va a Altres); 2016: CDC; 2019 i 2023: JxCat-Junts. Parlament 2024: Junts+." },
  { family: 'LLI', note: "Municipals 2019: Lliures. Defensant les Llibertats (1 regidor). Municipals 2023: Lliures per Roses - Ara Pacte Local (Pere Gotanegra, 2 regidors, espai del PDeCAT). PDeCAT a les generals 2023 i al Parlament 2021." },
  { family: 'GDP', note: "Gent del Poble de Roses (2015 i 2019) i Gent del Poble de Roses - Tots Empordà (2023): 2 regidors a cada mandat, al govern el 2019 (amb ERC i Junts) i el 2023 (amb PSC i Junts). No es presenta el 2027 (decisió de l'equip, 29/11/2026): el seu vot es reparteix." },
  { family: 'COM', note: "Mai han tingut llista municipal a Roses (2015-2023). Generals: En Comú Podem (2015-2019), Sumar (2023). No es presenten el 2027: el seu vot municipal ja és a la base del 2023." },
  { family: 'CUP', note: "Sense llista municipal a Roses. CUP-PR a les generals 2019N i 2023; no es presenta a les generals 2026 ni a les municipals 2027." },
  { family: 'AC', note: "No es va presentar a les municipals 2023. Parlament 2024 a Roses: 9,1%. Es presenta el 2027 (decisió de l'equip); no concorre a les generals." },
  { family: 'LOC', note: "Municipals 2015: Unió Municipal de Catalunya (1 regidor), Plataforma Cívica de Roses i Rosincs - Entesa. Sense equivalent a les generals." },
  { family: 'ALT', note: "Som Identitaris (2019), Unió (2015), PxC, Front Republicà (2019A), PACMA i llistes sense representació." },
];
