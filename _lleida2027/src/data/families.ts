// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `EQUIVALENCES` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'ERC' | 'JUN' | 'PSC' | 'CUP' | 'AC' | 'VOX' | 'PP' | 'COM' | 'CS' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  PSC: { id: 'PSC', name: 'PSC - Units - Candidatura de Progrés', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  ERC: { id: 'ERC', name: 'ERC - Acord Municipal', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  COM: { id: 'COM', name: 'Comú de Lleida i espai Comuns', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  CUP: { id: 'CUP', name: 'CUP - Amunt', short: 'CUP', color: '#b8a200', colorDark: '#e6d03a' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  LOC: { id: 'LOC', name: 'Altres llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des del PSC de Lleida (cap de llista 2027: Fèlix Larrosa, alcalde; sense coalicions). */
export const FOCUS: FamilyId = 'PSC';
/** Principal adversari: ERC (alcaldia 2019-2023, segona en vots el 2019). El 2023 PP, ERC i Junts van empatar a 5 regidors. */
export const RIVAL: FamilyId = 'ERC';

/** Mida del ple: Lleida té entre 100.001 i 200.000 habitants: 27 regidors (LOREG art. 179). */
export const SEATS = 27;
export const MAJ = 14;
export const SEATS_2023 = 27;

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'JUN', 'CS', 'PP', 'AC', 'VOX'];

/** Majories de referència (14 de 27). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'psc', label: 'PSC en solitari', members: ['PSC'], note: 'Majoria absoluta del PSC: 9 de 27 el 2023 (en va quedar a 5).', withFocus: true },
  { id: 'psc-erc', label: 'PSC + ERC', members: ['PSC', 'ERC'], note: 'Suma de les dues primeres forces de l’esquerra (14 de 27 el 2023: majoria justa).', withFocus: true },
  { id: 'psc-jun', label: 'PSC + Junts', members: ['PSC', 'JUN'], note: 'Suma del PSC amb Junts (14 de 27 el 2023: majoria justa).', withFocus: true },
  { id: 'psc-erc-com', label: 'PSC + ERC + Comuns', members: ['PSC', 'ERC', 'COM'], note: 'Esquerres amb el PSC (15 de 27 el 2023).', withFocus: true },
  { id: 'nopsc', label: 'ERC + Junts + Comuns + CUP', members: ['ERC', 'JUN', 'COM', 'CUP'], note: 'Majoria alternativa sense el PSC ni la dreta espanyola (11 de 27 el 2023).', withFocus: false },
  { id: 'right', label: 'Junts + PP + Vox + AC', members: ['JUN', 'PP', 'VOX', 'AC'], note: 'Suma del centre-dreta i la dreta (12 de 27 el 2023).', withFocus: false },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'PSC', note: "PSC - Candidatura de Progrés (2015, Àngel Ros: 8 regidors), PSC - Compromís per Lleida (2019: 7), PSC - Units - Candidatura de Progrés (2023, Fèlix Larrosa: 9). Cap de llista 2027: Fèlix Larrosa, sense coalicions." },
  { family: 'ERC', note: "Municipals: ERC - Avancem - Acord Municipal (2015: 3), ERC - Acord Municipal (2019: 7, Miquel Pueyo alcalde; 2023: 5). Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023); al 29N, ERC concorre amb Podem." },
  { family: 'JUN', note: "Municipals 2015: CiU (6). 2019: Junts per Catalunya - Lleida (6). 2023: Junts per Catalunya Lleida - Compromís Municipal (5). Generals: DL (2015), CDC (2016), JxCat-Junts. PDeCAT va a Altres." },
  { family: 'COM', note: "Municipals 2015: Comú de Lleida (2) i Entesa per Lleida - ICV-EUiA (0). 2019: Comú de Lleida - Podem - En Comú Guanyem (2). 2023: Comú de Lleida - Confluència (1). Generals: En Comú Podem (2015-2019), Sumar (2023)." },
  { family: 'CUP', note: "Municipals: Crida per Lleida - CUP (2015: 2), Crida - CUP - Amunt (2019: 0), CUP Lleida - Alternativa Municipalista (2023: 4,5%, sense regidors). No es presenta a les generals 2026." },
  { family: 'AC', note: "No es va presentar a les municipals 2023. Parlament 2024 a Lleida: 6,8%." },
  { family: 'LOC', note: "Municipals 2023: Activem Lleida - Ara Pacte Local (4,8%, a tocar de la barrera del 5%) i Valents (1,0%), sense regidors. 2019: Primàries i Ara Units." },
  { family: 'ALT', note: "PACMA, PDeCAT, Escons en Blanc, Front Republicà i candidatures sense representació." },
];
