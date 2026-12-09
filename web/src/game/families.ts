import type { Bilingual } from './types';

/** Familia de cada gen: define los grupos de colmena del arbol y las afinidades por pais de los sintomas. */
export const FAMILY_OF: Record<string, string> = {};
export const FAMILY_LABEL: Record<string, Bilingual & { accent?: string }> = {};

const fam = (id: string, es: string, en: string, genes: string[], accent?: string) => {
  FAMILY_LABEL[id] = { es, en, accent };
  for (const g of genes) FAMILY_OF[g] = id;
};

// Transmision
fam('t_contact', 'Contacto', 'Contact', ['contact', 'surfaces', 'pets', 'events', 'migrants']);
fam('t_air', 'Aire', 'Air', ['air1', 'air2', 'tourism']);
fam('t_water', 'Agua', 'Water', ['water1', 'water2', 'sewage', 'cargo']);
fam('t_blood', 'Sangre', 'Blood', ['blood', 'transplant']);
fam('t_vector', 'Vectores', 'Vectors', ['insects', 'birds', 'bats']);
fam('t_animal', 'Animales', 'Animals', ['rodents', 'livestock']);
// Sintomas
fam('s_resp', 'Respiratorios', 'Respiratory', ['cough', 'sneeze', 'pneumonia', 'inflammation', 'lungfail']);
fam('s_fever', 'Fiebre y piel', 'Fever & skin', ['headache', 'fever', 'sweating', 'insomnia', 'highfever', 'rash', 'abscesses']);
fam('s_digest', 'Digestivos', 'Digestive', ['nausea', 'vomiting', 'diarrhea', 'anemia', 'ulcers']);
fam('s_neuro', 'Neurológicos', 'Neurological', ['coma', 'paralysis', 'seizures', 'delirium', 'neuro', 'bloodthirst']);
fam('s_cardio', 'Cardio y órganos', 'Heart & organs', ['hemorrhage', 'organfail', 'cardiac', 'collapse']);
fam('s_immune', 'Inmunes', 'Immune', ['immunodef', 'cysts', 'necrosis']);
// Habilidades
fam('a_climate', 'Clima', 'Climate', ['heat1', 'heat2', 'cold1', 'cold2', 'arid1', 'arid2', 'adapt'], '#e8b923');
fam('a_cure', 'Contra la cura', 'Against the cure', ['drug1', 'drug2', 'drug3', 'antibiotic', 'genetic1', 'genetic2', 'genetic3', 'sabotage', 'dodge']);
fam('a_stealth', 'Sigilo y mutación', 'Stealth & mutation', ['stealth1', 'stealth2', 'hide', 'quarantine', 'smuggle', 'airfilter', 'mutation', 'fastmut']);
fam('a_dna', 'ADN', 'DNA', ['metabolic', 'catalytic', 'ionised']);
// Especiales
fam('n_trojan', 'Troyanos', 'Trojans', ['trojan1', 'trojan2', 'trojan3', 'roamers1', 'roamers2']);
fam('n_mind', 'Mente', 'Mind', ['breach', 'aggression', 'hallucinations', 'psychosis', 'brainhemorrhage', 'control', 'transcend']);
fam('z_horde', 'Hordas', 'Hordes', ['horde1', 'horde2', 'horde3', 'speed1', 'speed2']);
fam('z_reanim', 'Reanimación', 'Reanimation', ['reanim1', 'reanim2', 'reanim3', 'decay1', 'decay2', 'mummify']);
fam('z_infect', 'Contagio', 'Infection', ['fluids', 'bite']);
fam('m_colony', 'Colonias', 'Colonies', ['colonies', 'education', 'cohesion', 'migration']);
fam('m_travel', 'Viajes', 'Travel', ['travel', 'logistics', 'seafaring', 'pathfinders']);
fam('m_mind', 'Inteligencia', 'Intelligence', ['neurogenesis', 'warpaint', 'covert', 'primal']);
fam('v_flight', 'Vuelo', 'Flight', ['therian', 'wing1', 'wing2']);
fam('v_rage', 'Furia', 'Rage', ['rage', 'adrenal', 'infiltration', 'fury']);
fam('v_lair', 'Guaridas', 'Lairs', ['lair', 'healing', 'ritual']);
fam('v_night', 'Noche', 'Night', ['nightwraith', 'bloodline']);
fam('x_meteor', 'Meteoros', 'Meteors', ['meteor', 'geode', 'shower', 'armageddon']);
fam('x_align', 'Alineación', 'Alignment', ['align', 'bonding', 'amplify']);
fam('x_shatter', 'Fragmentación', 'Shatter', ['shatter', 'bloom']);
fam('x_water', 'Humedad', 'Humidity', ['hydrophobic', 'solute']);
fam('x_lattice', 'Red', 'Lattice', ['lattice', 'lattice2']);

export const familyOf = (id: string) => FAMILY_OF[id] ?? 'misc';

/** Bifurcaciones: dentro de cada grupo solo se puede comprar UN gen (los demas quedan bloqueados con candado). */
export const FORKS: string[][] = [
  ['water2', 'sewage', 'cargo'], ['air2', 'tourism'], ['birds', 'bats'],
  ['sneeze', 'pneumonia'], ['vomiting', 'diarrhea'], ['rash', 'highfever'], ['cysts', 'necrosis'], ['lungfail', 'coma'],
  ['quarantine', 'smuggle', 'airfilter'],
  ['aggression', 'hallucinations'], ['horde2', 'speed1'], ['reanim2', 'decay1'], ['education', 'cohesion'], ['logistics', 'migration'],
  ['wing1', 'healing'], ['geode', 'bonding'],
];
export const forkSiblings = (id: string): string[] => {
  const grp = FORKS.find((g2) => g2.includes(id));
  return grp ? grp.filter((x) => x !== id) : [];
};

/** Un gen es visible si ya esta comprado o todos sus requisitos lo estan (las raices siempre se ven). */
export function isVisibleGene(owned: string[], requires: string[], id: string): boolean {
  return owned.includes(id) || requires.length === 0 || requires.some((r) => owned.includes(r));
}
