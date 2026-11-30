// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `EQUIVALENCES` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'ERC' | 'JUN' | 'PSC' | 'CUP' | 'ARA' | 'AC' | 'VOX' | 'PP' | 'COM' | 'CS' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  ERC: { id: 'ERC', name: 'ERC - Acord Municipal', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  PSC: { id: 'PSC', name: 'PSC - Candidatura de Progrés', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  JUN: { id: 'JUN', name: 'Junts per Reus i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  ARA: { id: 'ARA', name: 'Ara Reus - Ara Pacte Local', short: 'Ara Reus', color: '#a3346f', colorDark: '#e27bb3' },
  CUP: { id: 'CUP', name: 'CUP - Amunt', short: 'CUP', color: '#b8a200', colorDark: '#e6d03a' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  PP: { id: 'PP', name: 'PP', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  COM: { id: 'COM', name: 'Comuns i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  LOC: { id: 'LOC', name: 'Altres llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des d'ERC Reus (cap de llista 2027: Daniel Recasens). */
export const FOCUS: FamilyId = 'ERC';
/** Principal adversari per l'alcaldia: PSC (Sandra Guaita, alcaldessa), primera força el 2023 amb 8 regidors. */
export const RIVAL: FamilyId = 'PSC';

/**
 * Mida del ple. Reus supera els 100.000 habitants: 27 regidors
 * (LOREG art. 179: 25 fins a 100.000 i un més per cada 100.000 o fracció; si el nombre és parell, se n'afegeix un).
 * Els plens de 2007 a 2023 també van ser de 27.
 */
export const SEATS = 27;
export const MAJ = 14;
export const SEATS_2023 = 27;

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'COM', 'ERC', 'PSC', 'LOC', 'ALT', 'ARA', 'JUN', 'CS', 'PP', 'AC', 'VOX'];

/** Majories de referència (14 de 27). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'gov', label: 'Govern actual (PSC + ERC + Ara Reus)', members: ['PSC', 'ERC', 'ARA'], note: 'Pacte de govern 2023-2027: PSC 8 + ERC 5 + Ara Reus 2 = 15 de 27.', withFocus: true },
  { id: 'erc-psc', label: 'ERC + PSC', members: ['ERC', 'PSC'], note: 'Les dues forces principals del govern actual (13 de 27 el 2023).', withFocus: true },
  { id: 'erc-jun-ara', label: 'ERC + Junts + Ara Reus', members: ['ERC', 'JUN', 'ARA'], note: 'Alternativa sense el PSC (12 de 27 el 2023).', withFocus: true },
  { id: 'erc-jun-ara-cup', label: 'ERC + Junts + Ara Reus + CUP', members: ['ERC', 'JUN', 'ARA', 'CUP'], note: 'Majoria alternativa amb alcaldia d\'ERC si fos la més votada del bloc (14 de 27 el 2023).', withFocus: true },
  { id: 'psc-jun', label: 'PSC + Junts', members: ['PSC', 'JUN'], note: 'Majoria sense ERC (13 de 27 el 2023).', withFocus: false },
  { id: 'psc-jun-ara', label: 'PSC + Junts + Ara Reus', members: ['PSC', 'JUN', 'ARA'], note: 'Majoria sense ERC (15 de 27 el 2023).', withFocus: false },
  { id: 'right', label: 'Junts + PP + Vox + AC', members: ['JUN', 'PP', 'VOX', 'AC'], note: 'Suma del centre-dreta i la dreta sense ERC ni PSC: majoria alternativa teòrica.', withFocus: false },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'ERC', note: "Municipals 2015: ERC - MES - Moviment d'Esquerres (Noemí Llauradó). Municipals 2019 i 2023: ERC - Acord Municipal (Llauradó; 2023: 5 regidors, al govern amb PSC i Ara Reus). Cap de llista 2027: Daniel Recasens. Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023). Generals 2026: ERC concorre amb Podem dins la mateixa llista." },
  { family: 'PSC', note: "PSC - Candidatura de Progrés a totes les municipals. 2023: Sandra Guaita, primera força (8 regidors) i alcaldessa." },
  { family: 'JUN', note: "Municipals 2015: CiU. Municipals 2019: Junts per Reus (JxCat-JUNTS, 7 regidors). Municipals 2023: Junts per Reus - Compromís Municipal (CM, 5). Generals 2015: Democràcia i Llibertat (Unió va a Altres); 2016: CDC; 2019 i 2023: JxCat-Junts. Parlament 2024: Junts+. PDeCAT (2021, 2023) va a Altres." },
  { family: 'ARA', note: "Ara Reus: 2015 i 2019 (sigles A, 2 regidors), 2023 Ara Reus - Ara Pacte Local (2 regidors, al govern). Sense equivalent a les generals." },
  { family: 'CUP', note: "Municipals 2015: CUP - Poble Actiu (6 regidors). 2019 i 2023: CUP - Amunt (3 i 2). Generals: CUP-PR (2019N, 2023). No es presenta a les generals 2026." },
  { family: 'COM', note: "Municipals 2019: En Comú Guanyem Reus (ECP-ECG). Municipals 2023: Reus En Comú Podem - Confluència (sense regidors). Generals: En Comú Podem (2015-2019), Sumar (2023). Europees 2024: Podemos." },
  { family: 'AC', note: "No es va presentar a les municipals 2023. Parlament 2024 a Reus: 4,0%. Presentació el 2027: hipòtesi (la premsa en parla com a probable); no concorre a les generals." },
  { family: 'LOC', note: "Municipals 2023: Reus en Moviment - Som Moviment d'Esquerres (3,9%), Entre Veïns Reus (2,0%) i Valents (1,7%), sense regidors. 2019: Entre Veïns, Reus per la República - Primàries. 2015: Denoureus, Movem Reus, Llista Unitària." },
  { family: 'ALT', note: "PxC, PACMA, PDeCAT, Front Republicà, dCIDE i candidatures sense representació." },
];
