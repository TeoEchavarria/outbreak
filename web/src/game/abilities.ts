import type { Bilingual } from './types';

export type AbilityTarget = 'infected' | 'any' | 'neighbor' | 'dead';

export interface AbilityDef {
  id: string;
  type: string; // tipo de patogeno al que pertenece
  needs: string; // gen que la desbloquea
  dna: number; // coste en ADN
  cd: number; // dias de enfriamiento base
  target: AbilityTarget;
  icon: string;
  name: Bilingual;
  desc: Bilingual;
}

/** Habilidades activas de las plagas especiales (nombres propios; el patron lo toma del genero "plague"). */
export const ABILITIES: AbilityDef[] = [
  { id: 'trojan', type: 'neural', needs: 'trojan1', dna: 0, cd: 14, target: 'any', icon: '✈️', name: { es: 'Avión troyano', en: 'Trojan plane' }, desc: { es: 'Un avión infectado aterriza en el país que elijas, aunque haya cerrado sus aeropuertos.', en: 'An infected plane lands in the country you pick, even if its airports are closed.' } },
  { id: 'horde', type: 'necro', needs: 'horde1', dna: 2, cd: 20, target: 'neighbor', icon: '🧟', name: { es: 'Horda', en: 'Horde' }, desc: { es: 'Lanza una horda a un país vecino por tierra, aunque la frontera esté sellada.', en: 'Send a horde to a land neighbor, even if the border is sealed.' } },
  { id: 'reanimate', type: 'necro', needs: 'reanim1', dna: 2, cd: 24, target: 'dead', icon: '⚰️', name: { es: 'Reanimar', en: 'Reanimate' }, desc: { es: 'Levanta una parte de los muertos de un país como infectados.', en: 'Raises part of a country’s dead as infected.' } },
  { id: 'colony', type: 'simian', needs: 'colonies', dna: 2, cd: 12, target: 'infected', icon: '🛖', name: { es: 'Crear colonia', en: 'Create colony' }, desc: { es: 'Funda una colonia en un país infectado: genera ADN y refuerza el contagio local.', en: 'Found a colony in an infected country: makes DNA and boosts local spread.' } },
  { id: 'travel', type: 'simian', needs: 'travel', dna: 2, cd: 18, target: 'any', icon: '🐒', name: { es: 'Viajar', en: 'Travel' }, desc: { es: 'Los simios infectados viajan al país que elijas.', en: 'Infected apes travel to the country you pick.' } },
  { id: 'flight', type: 'shadow', needs: 'therian', dna: 1, cd: 16, target: 'any', icon: '🦇', name: { es: 'Vuelo del vampiro', en: 'Vampire flight' }, desc: { es: 'El vampiro vuela al país que elijas y lo infecta.', en: 'The vampire flies to the country you pick and infects it.' } },
  { id: 'rage', type: 'shadow', needs: 'rage', dna: 1, cd: 14, target: 'infected', icon: '🩸', name: { es: 'Furia de sangre', en: 'Blood rage' }, desc: { es: 'Masacra a parte de un país infectado y te da ADN.', en: 'Massacres part of an infected country and gives you DNA.' } },
  { id: 'lair', type: 'shadow', needs: 'lair', dna: 2, cd: 12, target: 'infected', icon: '🏚️', name: { es: 'Guarida', en: 'Lair' }, desc: { es: 'Crea una guarida en un país infectado: genera ADN y refuerza el contagio local.', en: 'Build a lair in an infected country: makes DNA and boosts local spread.' } },
  { id: 'meteor', type: 'xeno', needs: 'meteor', dna: 2, cd: 12, target: 'any', icon: '☄️', name: { es: 'Meteoro', en: 'Meteor' }, desc: { es: 'Un meteoro cristaliza una parte de cualquier país.', en: 'A meteor crystallizes part of any country.' } },
  { id: 'align', type: 'xeno', needs: 'align', dna: 1, cd: 15, target: 'infected', icon: '🔷', name: { es: 'Alineación cristalina', en: 'Crystal alignment' }, desc: { es: 'Duplica el contagio de un país infectado durante unos días.', en: 'Doubles the spread in an infected country for a few days.' } },
  { id: 'shatter', type: 'xeno', needs: 'shatter', dna: 0, cd: 25, target: 'infected', icon: '💥', name: { es: 'Fragmentar', en: 'Shatter' }, desc: { es: 'Rompe a todos los infectados de un país y te da ADN.', en: 'Breaks every infected person in a country and gives you DNA.' } },
];
export const abilitiesFor = (type: string) => ABILITIES.filter((a) => a.type === type);
