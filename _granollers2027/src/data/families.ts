// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `equivalences` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'PSC' | 'ERC' | 'COM' | 'PP' | 'VOX' | 'JUN' | 'CS' | 'CUP' | 'AC' | 'PRI' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  PSC: { id: 'PSC', name: 'PSC', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  ERC: { id: 'ERC', name: 'ERC', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  COM: { id: 'COM', name: 'Comuns i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  CUP: { id: 'CUP', name: 'CUP', short: 'CUP', color: '#b8a200', colorDark: '#e6d03a' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  PRI: { id: 'PRI', name: 'Primàries Granollers', short: 'Primàries', color: '#a3346f', colorDark: '#e27bb3' },
  LOC: { id: 'LOC', name: 'Llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'PRI', 'JUN', 'CS', 'PP', 'VOX', 'AC'];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'COM', note: "Municipals 2015: ICV-EUiA + Ganemos Granollers (dues llistes). Municipals 2019: Podemos + Granollers En Comú (dues llistes). Municipals 2023: Granollers En Comú Podem (GECP). Generals 2015–2019: En Comú Podem. Generals 2023: Sumar. Generals 2026: Sumar / Frente Amplio; Podemos va dins la llista d'ERC." },
  { family: 'JUN', note: "Municipals 2015: CiU. Generals 2015: Democràcia i Llibertat (Unió, a part, va a Altres). Generals 2016: CDC. Generals 2019 i 2023: JxCat-Junts. Municipals 2019: Junts per Granollers. Municipals 2023: Junts per Granollers - Compromís Municipal (sigles CM). PDeCAT (2021, 2023) va a Altres." },
  { family: 'ERC', note: "Municipals 2015: ERC - Acció Granollers. Municipals 2019 i 2023: ERC - Acord Municipal. Generals 2026: ERC concorre amb Podem dins la mateixa llista (pacte de l'octubre de 2026)." },
  { family: 'CUP', note: "Municipals 2015: Crida per Granollers - CUP - Poble Actiu. Municipals 2019: Crida per Granollers - CUP - Amunt. Municipals 2023: CUP - Amunt. Front Republicà (generals 2019A) va a Altres. La CUP no es presenta a les generals 2026." },
  { family: 'PRI', note: "Municipals 2019: Granollers per la Independència - Primàries Catalunya (1 regidor). Municipals 2023: Primàries Granollers (PRIG, 2 regidors). Llista local amb regidors i sense equivalent a les generals: el model la fixa com a hipòtesi." },
  { family: 'LOC', note: "Municipals 2019: Som! Granollers. Municipals 2023: Tria Granollers - Ara PL + Valents + País con Gestores + 3e. Sense equivalent a les generals i sense regidors." },
];
