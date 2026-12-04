// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `equivalences` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'PSC' | 'ERC' | 'COM' | 'PP' | 'VOX' | 'JUN' | 'CS' | 'CUP' | 'AC' | 'ALH' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  PSC: { id: 'PSC', name: 'PSC', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  ERC: { id: 'ERC', name: 'ERC', short: 'ERC', color: '#e09b00', colorDark: '#f6b93b' },
  COM: { id: 'COM', name: 'Comuns i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  CUP: { id: 'CUP', name: 'CUP', short: 'CUP', color: '#b59b00', colorDark: '#e6cc2e' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'Aliança', color: '#3b4a5e', colorDark: '#8fa3bd' },
  ALH: { id: 'ALH', name: 'Alhora', short: 'Alhora', color: '#6b7f8e', colorDark: '#9fb2c0' },
  LOC: { id: 'LOC', name: 'Llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'JUN', 'ALH', 'CS', 'PP', 'VOX', 'AC'];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'COM', note: "Municipals 2015: ICV-EUiA + Viladecans Sí Pot + Guanyem (tres llistes separades). Municipals 2019: Podem + Viladecans En Comú (dues llistes). Municipals 2023: Viladecans En Comú Podem. Generals 2015–2019: En Comú Podem. Generals 2023: Sumar. Generals 2026: Sumar / Frente Amplio; Podemos va dins la llista d'ERC." },
  { family: 'JUN', note: "Municipals 2015: CiU. Generals 2015: Democràcia i Llibertat (+ Unió, comptada a part a la font). Generals 2016: CDC. Generals 2019: JxCat. Municipals i generals 2023: Junts. Municipals 2019: Junts per Viladecans. Municipals 2023: Junts per Viladecans - Compromís Municipal (sigles CM)." },
  { family: 'LOC', note: "Municipals 2019: A Tu Lado + Viladecans Sí Se Puede - Front Municipalista (escissió local, no integrada als comuns). Municipals 2023: A Tu Lado + Ara + Valents. Sense equivalent a les generals." },
  { family: 'ERC', note: "Generals 2026: ERC concorre amb Podem dins la mateixa llista (pacte de l'octubre de 2026)." },
];
