// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `EQUIVALENCES` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'ERC' | 'JUN' | 'PSC' | 'CUP' | 'IMP' | 'FNC' | 'AC' | 'VOX' | 'PP' | 'COM' | 'CS' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  ERC: { id: 'ERC', name: 'ERC - Acord Municipal', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent (2027: amb Avenç Nacionalista)', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  PSC: { id: 'PSC', name: 'PSC', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  CUP: { id: 'CUP', name: 'Fem Manresa - CUP', short: 'Fem-CUP', color: '#b8a200', colorDark: '#e6d03a' },
  IMP: { id: 'IMP', name: 'Impulsem Manresa', short: 'Impulsem', color: '#a3346f', colorDark: '#e27bb3' },
  FNC: { id: 'FNC', name: 'Front Nacional de Catalunya', short: 'FNC', color: '#7d3b2a', colorDark: '#d08a72' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  COM: { id: 'COM', name: 'Comuns i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  LOC: { id: 'LOC', name: 'Llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des d'ERC Manresa. */
export const FOCUS: FamilyId = 'ERC';
/** Principal adversari per l'alcaldia (Ramon Bacardit). */
export const RIVAL: FamilyId = 'JUN';

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'IMP', 'JUN', 'CS', 'PP', 'FNC', 'AC', 'VOX'];

/** Majories de referència (13 de 25). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'gov', label: 'Govern actual (ERC + PSC + Impulsem)', members: ['ERC', 'PSC', 'IMP'], note: 'Pacte de govern del mandat 2023-2027 (7 + 4 + 2 = 13).', withFocus: true },
  { id: 'left', label: 'ERC + PSC + Fem-CUP', members: ['ERC', 'PSC', 'CUP'], note: "Majoria d'esquerres.", withFocus: true },
  { id: 'erc-jun', label: 'ERC + Junts', members: ['ERC', 'JUN'], note: 'Fórmula del mandat 2019-2023.', withFocus: true },
  { id: 'alt', label: 'Junts + Impulsem + AC + FNC + PP + Vox', members: ['JUN', 'IMP', 'AC', 'FNC', 'PP', 'VOX'], note: "Suma de tot l'espai de centre-dreta i dreta sense ERC: l'única majoria alternativa teòrica sense el PSC.", withFocus: false },
  { id: 'jun-psc', label: 'Junts + PSC + Impulsem', members: ['JUN', 'PSC', 'IMP'], note: "Alternativa sense ERC i sense l'extrema dreta.", withFocus: false },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'ERC', note: "Municipals 2015, 2019 i 2023: ERC - Acord Municipal (Marc Aloy, cap de llista el 2019 i el 2023). Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023). Generals 2026: ERC concorre amb Podem dins la mateixa llista." },
  { family: 'JUN', note: "Municipals 2015: CiU. Municipals 2019: Junts per Manresa (sigles JxCAT - JUNTS). Municipals 2023: Junts per Manresa - Compromís Municipal (CM, Ramon Bacardit). Generals 2015: Democràcia i Llibertat (Unió, a part, va a Altres); 2016: CDC; 2019 i 2023: JxCat-Junts. Parlament 2024: Junts+. Municipals 2027: llista conjunta amb Avenç Nacionalista de Sergi Perramon («Pacte de la Llum», 6/3/2026)." },
  { family: 'IMP', note: "Municipals 2023: Impulsem Manresa - Ara Pacte Local (Joan Vila, 2 regidors, al govern). PDeCAT a les generals 2023 i al Parlament 2021 (mateix espai d'origen). Es presenta en solitari el 2027." },
  { family: 'FNC', note: "Municipals 2023: Front Nacional de Catalunya amb Sergi Perramon (2 regidors). Perramon va crear Avenç Nacionalista i va amb Junts el 2027; el FNC manté candidatura pròpia." },
  { family: 'CUP', note: "Municipals 2015: CUP - Poble Actiu. Municipals 2019 i 2023: Fem Manresa (CUP, EUiA i Som Alternativa). Front Republicà (generals 2019A) va a Altres. La CUP no es presenta a les generals 2026." },
  { family: 'COM', note: "Municipals 2015: ICV-Entesa. Municipals 2019: Manresa en Comú + Podemos (dues llistes). Municipals 2023: Manresa En Comú Podem. Generals: En Comú Podem (2015-2019), Sumar (2023). No es presenten a les municipals 2027 (decisió de l'equip); el seu vot es reparteix entre ERC, PSC i Fem-CUP." },
  { family: 'LOC', note: "Municipals 2015: Democràcia Municipal (1 regidor) i Millor Manresa. Municipals 2019: Primàries Manresa. Sense equivalent a les generals." },
  { family: 'ALT', note: "PxC (2015), Unió (2015), Front Republicà (2019A), PACMA i llistes sense representació." },
];
