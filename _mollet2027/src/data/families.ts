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
  ERC: { id: 'ERC', name: 'Ara Mollet - ERC', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  PSC: { id: 'PSC', name: 'PSC - Candidatura de Progrés', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  COM: { id: 'COM', name: 'Mollet en Comú i espai Comuns', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  CUP: { id: 'CUP', name: 'CUP - Guanyem Mollet', short: 'CUP', color: '#b8a200', colorDark: '#e6d03a' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  LOC: { id: 'LOC', name: 'Altres llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des d'ERC Mollet (cap de llista 2027: Sergi Suárez; EUiA dins la llista, sense coalició). */
export const FOCUS: FamilyId = 'ERC';
/** Partit de govern: PSC (Mireia Dionisio, alcaldessa), 12 de 25 el 2023. */
export const RIVAL: FamilyId = 'PSC';

/** Mida del ple: Mollet té entre 50.001 i 100.000 habitants: 25 regidors (LOREG art. 179), els mateixos des del 2007. */
export const SEATS = 25;
export const MAJ = 13;
export const SEATS_2023 = 25;

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'JUN', 'CS', 'PP', 'AC', 'VOX'];

/** Majories de referència (13 de 25). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'psc', label: 'PSC en solitari', members: ['PSC'], note: 'Majoria absoluta del PSC: 12 de 25 el 2023 (en va quedar a 1).', withFocus: false },
  { id: 'psc-com', label: 'PSC + Comuns', members: ['PSC', 'COM'], note: 'Majoria del mandat 2023-2027: el PSC governa amb el suport de Mollet en Comú (15 de 25).', withFocus: false },
  { id: 'psc-erc', label: 'PSC + ERC', members: ['PSC', 'ERC'], note: 'Majoria amb ERC dins el govern (17 de 25 el 2023).', withFocus: true },
  { id: 'esq', label: 'ERC + Comuns + CUP', members: ['ERC', 'COM', 'CUP'], note: 'Esquerres sense el PSC (8 de 25 el 2023).', withFocus: true },
  { id: 'nopsc', label: 'ERC + Comuns + Junts + CUP', members: ['ERC', 'COM', 'JUN', 'CUP'], note: 'Majoria alternativa sense el PSC ni la dreta (9 de 25 el 2023).', withFocus: true },
  { id: 'right', label: 'Junts + PP + Vox + AC', members: ['JUN', 'PP', 'VOX', 'AC'], note: 'Suma del centre-dreta i la dreta (5 de 25 el 2023).', withFocus: false },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'ERC', note: "Municipals: Ara Mollet - ERC (2015: 5 regidors), Ara Mollet ERC - MES (2019: 6), Ara Mollet - ERC - EUiA (2023: 5, Marta Vilaret). Cap de llista 2027: Sergi Suárez, amb EUiA dins la llista i sense coalició. Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023); al 29N, ERC concorre amb Podem." },
  { family: 'PSC', note: "PSC - Candidatura de Progrés a totes les municipals. Josep Monràs fins al 2023; Mireia Dionisio des del 2023 (12 regidors)." },
  { family: 'COM', note: "Municipals 2015: Canviem Mollet - Entesa (7). 2019: Mollet en Comú (4) i Podemos (2). 2023: Mollet en Comú Podem (3). Generals: En Comú Podem (2015-2019), Sumar (2023). Europees 2024: Podemos." },
  { family: 'JUN', note: "Municipals 2015: CiU. 2019: Junts per Mollet. 2023: Junts per Catalunya Mollet - Compromís Municipal (1). Generals: DL (2015), CDC (2016), JxCat-Junts. PDeCAT va a Altres." },
  { family: 'CUP', note: "Municipals: CUP - Poble Actiu (2015), CUP - Amunt (2019), Guanyem Mollet - CUP - Amunt (2023), sense regidors. No es presenta a les generals 2026." },
  { family: 'AC', note: "No es va presentar a les municipals 2023. Parlament 2024 a Mollet: 1,6%." },
  { family: 'LOC', note: "Municipals 2023: CMM (2,7%), Valents (1,0%) i Tots Junts per Mollet - Ara Pacte Local (0,6%), sense regidors." },
  { family: 'ALT', note: "PxC, Pirates, PACMA, PDeCAT, Front Republicà i candidatures sense representació." },
];
