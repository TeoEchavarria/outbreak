import type { Effects, Upgrade } from './types';

const s = (
  only: string, id: string, cost: number, requires: string[], fx: Partial<Effects>,
  es: [string, string], en: [string, string],
): Upgrade => ({ id, cat: 'special', cost, requires, fx, only, name: { es: es[0], en: en[0] }, desc: { es: es[1], en: en[1] } });

/** Arboles propios de cada plaga especial (nombres originales, inspirados en las habilidades activas del genero). */
const RAW: Upgrade[] = [
  // ---- Gusano neural: aviones troyanos y sintomas mentales ----
  s('neural', 'trojan1', 6, [], { abilPower: 0.3 }, ['Avión troyano', 'Desbloquea la habilidad: un avión infectado aterriza donde quieras, aunque cierren los aeropuertos.'], ['Trojan plane', 'Unlocks the ability: an infected plane lands anywhere, even with airports closed.']),
  s('neural', 'trojan2', 10, ['trojan1'], { abilCd: 3, abilPower: 0.4 }, ['Troyanos II', 'Más pasajeros infectados y menos espera.'], ['Trojans II', 'More infected passengers, less waiting.']),
  s('neural', 'trojan3', 16, ['trojan2'], { abilCd: 4, abilPower: 0.6 }, ['Troyanos III', 'Una flota entera de aviones infectados.'], ['Trojans III', 'A whole fleet of infected planes.']),
  s('neural', 'roamers1', 8, ['trojan1'], { abilPower: 0.5 }, ['Pasajeros infectados I', 'Cada avión troyano siembra más infección.'], ['Infected passengers I', 'Each trojan plane seeds more infection.']),
  s('neural', 'roamers2', 14, ['roamers1'], { abilPower: 0.8 }, ['Pasajeros infectados II', 'Brotes masivos al aterrizar.'], ['Infected passengers II', 'Massive outbreaks on landing.']),
  s('neural', 'breach', 5, [], { stealth: 0.2 }, ['Brecha neural', 'El gusano entra al cerebro: pasa desapercibido.'], ['Neural breach', 'The worm enters the brain: it goes unnoticed.']),
  s('neural', 'aggression', 9, ['breach'], { severity: 1, crowd: 0.03 }, ['Agresión', 'Peleas y disturbios que contagian.'], ['Aggression', 'Fights and riots that spread it.']),
  s('neural', 'hallucinations', 9, ['breach'], { severity: 1, crowd: 0.02, evade: 0.1 }, ['Alucinaciones', 'Las víctimas desobedecen las cuarentenas.'], ['Hallucinations', 'Victims ignore quarantines.']),
  s('neural', 'psychosis', 20, ['aggression', 'hallucinations'], { severity: 2, lethality: 0.003, crowd: 0.04 }, ['Psicosis', 'Conducta errática y contagio social.'], ['Psychosis', 'Erratic behavior and social spread.']),
  s('neural', 'brainhemorrhage', 32, ['psychosis'], { severity: 2, lethality: 0.012 }, ['Hemorragia cerebral', 'El golpe final del gusano.'], ['Brain hemorrhage', 'The worm’s final blow.']),
  s('neural', 'control', 28, ['psychosis'], { evade: 0.2, stealth: 0.15 }, ['Control mental', 'Las autoridades miran hacia otro lado.'], ['Mind control', 'Authorities look the other way.']),
  s('neural', 'transcend', 55, ['control', 'trojan3'], { infectivity: 0.04, evade: 0.25 }, ['Transcendencia', 'La humanidad obedece al gusano.'], ['Transcendence', 'Humanity obeys the worm.']),
  // ---- Virus necro: hordas y reanimacion ----
  s('necro', 'horde1', 6, [], { abilPower: 0.3 }, ['Instinto de horda', 'Desbloquea la habilidad: lanza una horda a un país vecino por tierra.'], ['Horde instinct', 'Unlocks the ability: send a horde to a neighboring country by land.']),
  s('necro', 'horde2', 11, ['horde1'], { abilPower: 0.5 }, ['Mentalidad de horda', 'Hordas más grandes.'], ['Horde mentality', 'Bigger hordes.']),
  s('necro', 'horde3', 18, ['horde2'], { abilPower: 0.8, abilCd: 3 }, ['Vocalización de horda', 'Gritos que reúnen multitudes.'], ['Horde vocalization', 'Cries that gather crowds.']),
  s('necro', 'speed1', 8, ['horde1'], { abilCd: 3 }, ['Movimiento discinético', 'Las hordas avanzan antes.'], ['Dyskinetic movement', 'Hordes move sooner.']),
  s('necro', 'speed2', 14, ['speed1'], { abilCd: 4, severity: 1 }, ['Cuádriceps hipertrofiados', 'Carreras de zombis.'], ['Engorged quadriceps', 'Zombie sprints.']),
  s('necro', 'reanim1', 7, [], { revive: 0.1 }, ['Reanimación regenerativa', 'Desbloquea la habilidad: levanta a los muertos de un país.'], ['Regenerative reanimation', 'Unlocks the ability: raise a country’s dead.']),
  s('necro', 'reanim2', 13, ['reanim1'], { revive: 0.12 }, ['Bio-síntesis regenerativa', 'Más cuerpos se levantan.'], ['Regenerative bio-synthesis', 'More bodies rise.']),
  s('necro', 'reanim3', 20, ['reanim2'], { revive: 0.15, lethality: 0.002 }, ['Metástasis craneal', 'Cerebros que no se apagan.'], ['Cranial metastasis', 'Brains that do not shut down.']),
  s('necro', 'decay1', 9, [], { antiCure: 0.05, revive: 0.05 }, ['Retraso autolítico', 'Los cuerpos tardan en pudrirse.'], ['Autolytic delay', 'Bodies take longer to rot.']),
  s('necro', 'decay2', 15, ['decay1'], { antiCure: 0.08, revive: 0.06 }, ['Resistencia putrefacta', 'Zombis duraderos.'], ['Putrefactive resistance', 'Durable zombies.']),
  s('necro', 'mummify', 24, ['decay2'], { heatRes: 0.3, coldRes: 0.3, revive: 0.05 }, ['Momificación', 'Resisten calor y frío.'], ['Mummification', 'They resist heat and cold.']),
  s('necro', 'fluids', 5, [], { infectivity: 0.02, medical: 0.02 }, ['Fluidos corporales', 'Contagio por sangre y saliva.'], ['Body fluids', 'Spread through blood and saliva.']),
  s('necro', 'bite', 12, ['fluids'], { crowd: 0.03, infectivity: 0.02 }, ['Mordisco infeccioso', 'Cada mordisco es un nuevo caso.'], ['Infectious bite', 'Every bite is a new case.']),
  // ---- Gripe simia: colonias de simios y viajes ----
  s('simian', 'colonies', 7, [], { abilPower: 0.3 }, ['Colonias de simios', 'Desbloquea la habilidad: crea una colonia que genera ADN y refuerza el contagio local.'], ['Ape colonies', 'Unlocks the ability: found a colony that makes DNA and boosts local spread.']),
  s('simian', 'education', 12, ['colonies'], { structDna: 0.12 }, ['Educación', 'Las colonias generan más ADN.'], ['Education', 'Colonies make more DNA.']),
  s('simian', 'cohesion', 8, ['colonies'], { structBoost: 0.6 }, ['Cohesión social', 'Contagio local reforzado.'], ['Social cohesion', 'Local spread boosted.']),
  s('simian', 'migration', 10, ['colonies'], { abilPower: 0.4 }, ['Migración simia', 'Las colonias se expanden más.'], ['Ape migration', 'Colonies expand further.']),
  s('simian', 'travel', 6, [], { abilPower: 0.3 }, ['Viaje organizado', 'Desbloquea la habilidad: los simios viajan a otro país.'], ['Organized travel', 'Unlocks the ability: apes travel to another country.']),
  s('simian', 'logistics', 8, ['travel'], { abilCd: 3 }, ['Logística', 'Viajes más frecuentes.'], ['Logistics', 'More frequent trips.']),
  s('simian', 'seafaring', 10, ['travel'], { abilCd: 3, abilPower: 0.3 }, ['Navegación', 'Cruzan el mar en grupos grandes.'], ['Seafaring', 'They cross the sea in big groups.']),
  s('simian', 'pathfinders', 14, ['logistics'], { abilPower: 0.6 }, ['Exploradores', 'Encuentran los caminos sin control.'], ['Pathfinders', 'They find the unguarded roads.']),
  s('simian', 'neurogenesis', 15, [], { mutRate: 0.02, infectivity: 0.02 }, ['Neurogénesis simia', 'Simios más inteligentes, más mutaciones.'], ['Simian neurogenesis', 'Smarter apes, more mutations.']),
  s('simian', 'warpaint', 10, ['neurogenesis'], { evade: 0.15 }, ['Pintura de guerra', 'Ritos que burlan las medidas.'], ['War paint', 'Rituals that dodge measures.']),
  s('simian', 'covert', 14, ['warpaint'], { stealth: 0.2 }, ['Pericia encubierta', 'Pasan desapercibidos.'], ['Covert expertise', 'They go unnoticed.']),
  s('simian', 'primal', 12, ['neurogenesis'], { structBoost: 0.5, structDna: 0.06 }, ['Instinto primal', 'Las colonias prosperan.'], ['Primal awareness', 'Colonies thrive.']),
  // ---- Plaga sombra: vuelo, furia de sangre y guaridas ----
  s('shadow', 'therian', 6, [], { abilPower: 0.3 }, ['Teriantropía', 'Desbloquea la habilidad: el vampiro vuela a otro país.'], ['Therianthropy', 'Unlocks the ability: the vampire flies to another country.']),
  s('shadow', 'wing1', 8, ['therian'], { abilCd: 3 }, ['Velocidad de vuelo I', 'Vuelos más frecuentes.'], ['Flight speed I', 'More frequent flights.']),
  s('shadow', 'wing2', 13, ['wing1'], { abilCd: 4 }, ['Velocidad de vuelo II', 'Casi instantáneo.'], ['Flight speed II', 'Almost instant.']),
  s('shadow', 'rage', 8, [], { abilPower: 0.3 }, ['Furia de sangre', 'Desbloquea la habilidad: masacra un país y obtienes ADN.'], ['Blood rage', 'Unlocks the ability: massacre a country and gain DNA.']),
  s('shadow', 'adrenal', 7, ['rage'], { abilPower: 0.5 }, ['Oleada de adrenalina', 'La furia golpea más fuerte.'], ['Adrenal surge', 'The rage hits harder.']),
  s('shadow', 'infiltration', 14, ['adrenal'], { abilPower: 0.8 }, ['Infiltración oscura', 'Ataques devastadores.'], ['Dark infiltration', 'Devastating attacks.']),
  s('shadow', 'fury', 30, ['infiltration'], { abilPower: 1.2, lethality: 0.004 }, ['Furia demoníaca', 'Una matanza total.'], ['Demonic fury', 'A total slaughter.']),
  s('shadow', 'lair', 7, [], { abilPower: 0.2 }, ['Guarida', 'Desbloquea la habilidad: crea una guarida que genera ADN y refuerza el contagio local.'], ['Lair', 'Unlocks the ability: build a lair that makes DNA and boosts local spread.']),
  s('shadow', 'healing', 9, ['lair'], { structDna: 0.08 }, ['Sanación en guarida', 'Las guaridas generan más ADN.'], ['Lair healing', 'Lairs make more DNA.']),
  s('shadow', 'ritual', 15, ['healing'], { structBoost: 0.7 }, ['Ritual oscuro', 'Contagio local reforzado.'], ['Dark ritual', 'Local spread boosted.']),
  s('shadow', 'nightwraith', 8, [], { stealth: 0.25 }, ['Espectro nocturno', 'Más difícil de detectar.'], ['Night wraith', 'Harder to detect.']),
  s('shadow', 'bloodline', 13, ['nightwraith'], { antiCure: 0.1, evade: 0.15 }, ['Sangre ancestral', 'La cura funciona peor.'], ['Ancient blood', 'The cure works worse.']),
  // ---- Cristal alienigena: meteoros, alineacion y fragmentacion ----
  s('xeno', 'meteor', 6, [], { abilPower: 0.3 }, ['Ancla gravimétrica', 'Desbloquea la habilidad: un meteoro cristaliza parte de un país.'], ['Gravimetric tether', 'Unlocks the ability: a meteor crystallizes part of a country.']),
  s('xeno', 'geode', 9, ['meteor'], { abilPower: 0.4 }, ['Estallido geódico', 'Impactos más grandes.'], ['Geode burst', 'Bigger impacts.']),
  s('xeno', 'shower', 16, ['geode'], { abilPower: 0.7, abilCd: 3 }, ['Lluvia de meteoros', 'Varios impactos a la vez.'], ['Meteor shower', 'Several impacts at once.']),
  s('xeno', 'armageddon', 34, ['shower'], { abilPower: 1.4, abilCd: 4 }, ['Armagedón', 'Un impacto que cambia el continente.'], ['Armageddon', 'An impact that changes the continent.']),
  s('xeno', 'align', 7, [], { abilPower: 0.3 }, ['Alineación cristalina', 'Desbloquea la habilidad: acelera el contagio de un país durante unos días.'], ['Crystal alignment', 'Unlocks the ability: speeds up a country’s spread for a few days.']),
  s('xeno', 'bonding', 11, ['align'], { abilPower: 0.5 }, ['Enlace atómico', 'Alineación más duradera.'], ['Atomic bonding', 'Longer alignment.']),
  s('xeno', 'amplify', 18, ['bonding'], { abilPower: 0.8, abilCd: 3 }, ['Amplificación tectónica', 'La resonancia se extiende.'], ['Tectonic amplification', 'The resonance spreads.']),
  s('xeno', 'shatter', 8, [], { abilPower: 0.3 }, ['Fragmentación', 'Desbloquea la habilidad: rompe a todos los infectados de un país y obtienes ADN.'], ['Shatter', 'Unlocks the ability: break all infected in a country and gain DNA.']),
  s('xeno', 'bloom', 12, ['shatter'], { abilPower: 0.5 }, ['Floración cristalina', 'Más ADN al fragmentar.'], ['Crystal bloom', 'More DNA when shattering.']),
  s('xeno', 'hydrophobic', 10, [], { heatRes: 0.3 }, ['Superficie hidrófoba', 'Resiste mejor la humedad y el calor.'], ['Hydrophobic surface', 'Resists humidity and heat better.']),
  s('xeno', 'solute', 16, ['hydrophobic'], { heatRes: 0.4 }, ['Saturación de soluto', 'Casi inmune a los trópicos.'], ['Solute saturation', 'Nearly immune to the tropics.']),
  s('xeno', 'lattice', 9, [], { infectivity: 0.03 }, ['Red replicante', 'El cristal se copia a sí mismo.'], ['Replicating lattice', 'The crystal copies itself.']),
  s('xeno', 'lattice2', 15, ['lattice'], { infectivity: 0.05 }, ['Optimización de red', 'Crecimiento acelerado.'], ['Lattice optimization', 'Accelerated growth.']),
];

// Los genes exclusivos de una plaga especial son mas potentes que los estandar (compensa el ADN limitado que cuestan).
const POWER = 2.4;
const CHEAP = 0.75; // los genes especiales cuestan menos que los estandar
const SCALED: (keyof Effects)[] = ['infectivity', 'lethality', 'severity', 'stealth', 'evade', 'crowd', 'medical', 'heatRes', 'coldRes', 'antiCure'];
export const SPECIAL_UPGRADES: Upgrade[] = RAW.map((u) => ({
  ...u,
  cost: Math.max(3, Math.round(u.cost * CHEAP)),
  fx: Object.fromEntries(Object.entries(u.fx).map(([k, v]) => [k, SCALED.includes(k as keyof Effects) && (v ?? 0) > 0 ? +((v ?? 0) * POWER).toFixed(4) : v])) as Partial<Effects>,
}));
