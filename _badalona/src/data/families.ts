// Espais polítics: agrupen candidatures equivalents entre convocatòries.
// Cada equivalència es documenta a `EQUIVALENCES` perquè no es barregin coalicions sense explicar-ho.
export type FamilyId = 'ERC' | 'PSC' | 'PP' | 'COM' | 'GBE' | 'JUN' | 'VOX' | 'AC' | 'CUP' | 'CS' | 'GER' | 'LOC' | 'ALT';

export interface Family {
  id: FamilyId;
  name: string;
  short: string;
  color: string;      // sèrie en mode clar
  colorDark: string;  // sèrie en mode fosc (revisada per contrast, no invertida)
}

export const FAMILIES: Record<FamilyId, Family> = {
  ERC: { id: 'ERC', name: 'ERC Badalona', short: 'ERC', color: '#e8850c', colorDark: '#ffa94d' },
  PSC: { id: 'PSC', name: 'PSC', short: 'PSC', color: '#d8102a', colorDark: '#ff4d5e' },
  PP: { id: 'PP', name: 'PP (Xavier García Albiol)', short: 'PP', color: '#1f63c6', colorDark: '#5b9bf0' },
  COM: { id: 'COM', name: 'Badalona en Comú Podem i espai Sumar', short: 'Comuns', color: '#7a3d9c', colorDark: '#b78ad6' },
  GBE: { id: 'GBE', name: 'Guanyem Badalona en Comú', short: 'Guanyem', color: '#b8a200', colorDark: '#e6d03a' },
  JUN: { id: 'JUN', name: 'Junts i espai convergent', short: 'Junts', color: '#138f8c', colorDark: '#3cc2bd' },
  VOX: { id: 'VOX', name: 'Vox', short: 'Vox', color: '#4f9a2c', colorDark: '#7cc95a' },
  AC: { id: 'AC', name: 'Aliança Catalana', short: 'AC', color: '#3b4a5e', colorDark: '#8fa3bd' },
  CUP: { id: 'CUP', name: 'CUP (generals i Parlament)', short: 'CUP', color: '#8a7a00', colorDark: '#c9b830' },
  CS: { id: 'CS', name: 'Ciutadans', short: 'Cs', color: '#e8622a', colorDark: '#ff8a55' },
  GER: { id: 'GER', name: 'Guanyem - ERC (coalició de 2019)', short: 'GBeC-ERC 19', color: '#c76a2c', colorDark: '#e39a62' },
  LOC: { id: 'LOC', name: 'Altres llistes locals', short: 'Locals', color: '#8a8780', colorDark: '#a9a69f' },
  ALT: { id: 'ALT', name: 'Altres candidatures', short: 'Altres', color: '#b4b1aa', colorDark: '#6f6c66' },
};

/** Espai del client: tot el producte es llegeix des d'ERC Badalona (cap de llista: Àlex Montornès). */
export const FOCUS: FamilyId = 'ERC';
/** Competidor directe d'ERC pel vot (correlació d'errors a la simulació): PSC, primera força de l'oposició el 2023. */
export const RIVAL: FamilyId = 'PSC';
/** Força de govern: PP d'Albiol, majoria absoluta el 2023 (18 de 27). */
export const GOV: FamilyId = 'PP';

/** Mida del ple: Badalona té més de 100.000 habitants. LOREG art. 179: 25 + 1 per cada 100.000 o fracció → 27. Majoria absoluta: 14. */
export const SEATS = 27;
export const MAJ = 14;
export const SEATS_2023 = 27;

// Ordre ideològic aproximat per a l'hemicicle (d'esquerra a dreta).
export const SEAT_ORDER: FamilyId[] = ['CUP', 'GBE', 'COM', 'ERC', 'GER', 'PSC', 'LOC', 'ALT', 'JUN', 'AC', 'CS', 'PP', 'VOX'];

/** Majories de referència (14 de 27). Una coalició és una suma aritmètica: no pressuposa cap pacte. */
export const COALITIONS: { id: string; label: string; members: FamilyId[]; note: string; withFocus: boolean }[] = [
  { id: 'pp', label: 'PP sol (majoria absoluta d\'Albiol)', members: ['PP'], note: 'El 2023: 18 de 27. Sense majoria absoluta, Albiol continua sent alcalde si no hi ha una majoria alternativa (LOREG art. 196).', withFocus: false },
  { id: 'right', label: 'PP + Vox + AC', members: ['PP', 'VOX', 'AC'], note: 'Suma de la dreta. Vox i AC no tenien regidors el 2023.', withFocus: false },
  { id: 'left', label: 'PSC + ERC + Comuns + Guanyem', members: ['PSC', 'ERC', 'COM', 'GBE'], note: "Alternativa d'esquerres (governs de 2015 i 2020-2023). El 2023: 9 de 27.", withFocus: true },
  { id: 'alt', label: 'Esquerres + Junts', members: ['PSC', 'ERC', 'COM', 'GBE', 'JUN'], note: 'Tota l\'oposició possible sense PP, Vox ni AC. El 2023 Junts no va entrar al ple.', withFocus: true },
  { id: 'erc-psc', label: 'ERC + PSC', members: ['ERC', 'PSC'], note: 'Les dues primeres forces de l\'oposició el 2023 (6 de 27).', withFocus: true },
  { id: 'sob', label: 'ERC + Comuns + Guanyem', members: ['ERC', 'COM', 'GBE'], note: "Esquerra sense el PSC (base del govern de Dolors Sabater, 2015-2018). El 2023: 5 de 27.", withFocus: true },
];

export const EQUIVALENCES: { family: FamilyId; note: string }[] = [
  { family: 'ERC', note: "Municipals 2015: ERC - Avancem - MES - Acord Municipal. Municipals 2019: dins la coalició Guanyem Badalona en Comú - ERC - Avancem - MES - AM (24,5%, 7 regidors), que no es pot separar: es comptabilitza a part (espai «GBeC-ERC 2019») i no entra al calibratge. Municipals 2023: ERC - Acord Municipal (Àlex Montornès, 2 regidors). Generals: ERC-Catalunya Sí (2015, 2016), ERC-Sobiranistes (2019), ERC (2023). Generals 2026: ERC concorre amb Podem dins la mateixa llista. Municipals 2027: ERC sola (decisió de l'equip, 29/11/2026)." },
  { family: 'GBE', note: "Guanyem Badalona en Comú: 2015 (BADALONA EN COMÚ-PA, Dolors Sabater, 17,5%, 5 regidors, alcaldia 2015-2018); 2019 en coalició amb ERC; 2023 Guanyem Badalona en Comú - Municipalistes de Catalunya (6,1%, 1 regidor). Espai municipalista proper a la CUP, que no presenta llista pròpia a les municipals de Badalona. 2027: Marcel Vivet, per separat d'ERC. Hipòtesi de l'equip: el relleu de Dolors Sabater fa passar uns 2.500 vots de Guanyem a ERC." },
  { family: 'COM', note: "Municipals 2015: ICV-EUiA (6,7%). 2019: Badalona en Comú Podem - En Comú Guanyem. 2023: Badalona en Comú Podem - Confluència (7,0%, 2 regidors). Generals: En Comú Podem (2015-2019), Sumar (2023). Parlament 2024: Comuns Sumar. 2027: per separat." },
  { family: 'JUN', note: "Municipals 2015: CiU. 2019: Junts per Catalunya - Badalona. 2023: Junts - Compromís Municipal (CM, David Torrents, 4,8%, sense regidors). Generals 2015: Democràcia i Llibertat; 2016: CDC; 2019 i 2023: JxCat-Junts. PDeCAT (2021, 2023) va a Altres. 2027: Mercè Escudero." },
  { family: 'PP', note: "PP amb Xavier García Albiol de cap de llista a totes les municipals des de 2011 (alcalde 2011-2015, 2020-2021 i des de 2023). Generals 2026: Albiol encapçala la llista del PP per Barcelona." },
  { family: 'CUP', note: "Sense llista municipal pròpia a Badalona: el seu espai municipal és Guanyem. CUP-PR a les generals 2019N i 2023; CUP al Parlament. No es presenta a les generals 2026." },
  { family: 'AC', note: "No es va presentar a les municipals 2023. Parlament 2024 a Badalona: 1,8%. Es presenta el 2027 (decisió de l'equip); no concorre a les generals." },
  { family: 'LOC', note: "Municipals 2023: Valents (0,6%), Badalona Suma - Ara Pacte Local (0,5%) i FNC (0,2%). 2019: Tú Eres Badalona i Assemblea Gent Transparent. 2015: Fem Badalona, RED i Llei. Sense equivalent a les generals i sense opcions d'escó." },
  { family: 'ALT', note: "PACMA, PDeCAT, Front Obrer, Recortes Cero, Se Acabó la Fiesta, Podemos a les europees 2024 i llistes sense representació." },
];
