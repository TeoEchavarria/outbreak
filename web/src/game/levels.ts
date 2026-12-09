import type { Bilingual, Difficulty, Effects } from './types';
import { FIRST_INFINITE_ID, generateProgressiveLevel } from './progressive';

export type PathogenType = 'virus' | 'bacteria' | 'fungus' | 'parasite' | 'neural' | 'necro' | 'simian' | 'shadow' | 'xeno';

/** Reglas especiales que lee el motor. */
export interface Special {
  lateKill?: number; // la letalidad solo se activa al superar esta fraccion de mundo infectado
  ignoreAirClosed?: boolean; // 'aviones troyanos': vuela aunque cierren aeropuertos
  revive?: number; // fraccion de los muertos que vuelve a ser infecciosa
  leapEvery?: number; // dias entre saltos de especie
  noClimate?: boolean;
  airBoost?: number;
  lethalRamp?: number; // letalidad extra por dia
  snowball?: number; // el contagio crece con el % mundial infectado
  ignoreHealth?: boolean;
}
export type Objective =
  | { kind: 'extinction' }
  | { kind: 'countries'; n: number }
  | { kind: 'infectedPct'; pct: number }
  | { kind: 'deadPct'; pct: number };

export interface PathogenInfo {
  name: Bilingual;
  desc: Bilingual;
  base: Partial<Effects>;
  free: string[]; // mejoras que ya trae
  cure: number; // multiplicador de la velocidad de la cura
  special?: boolean;
  color?: string;
  sp?: Special;
}

export const PATHOGENS = {
  virus: {
    name: { es: 'Virus', en: 'Virus' },
    desc: { es: 'Muta solo: genera mejoras gratis con el tiempo.', en: 'Mutates on its own: generates free upgrades over time.' },
    base: {}, free: ['mutation'], cure: 1,
  },
  bacteria: {
    name: { es: 'Bacteria', en: 'Bacteria' },
    desc: { es: 'Resistente al clima y a la cura, pero contagia menos.', en: 'Climate and cure resistant, but spreads less.' },
    base: { infectivity: -0.006, heatRes: 0.15, coldRes: 0.15, antiCure: 0.1 }, free: [], cure: 0.88,
  },
  fungus: {
    name: { es: 'Hongo', en: 'Fungus' },
    desc: { es: 'Lento pero difícil de detectar. Le cuesta el calor.', en: 'Slow but hard to detect. Struggles in heat.' },
    base: { infectivity: -0.014, stealth: 0.35, coldRes: 0.3, heatRes: -0.1 }, free: [], cure: 0.85,
  },
  parasite: {
    name: { es: 'Parásito', en: 'Parasite' },
    desc: { es: 'Casi invisible, pero se propaga despacio y mata poco.', en: 'Nearly invisible, but spreads slowly and kills little.' },
    base: { infectivity: -0.008, stealth: 0.5 }, free: [], cure: 0.8,
  },
} as unknown as Record<PathogenType, PathogenInfo>;

PATHOGENS.neural = {
  name: { es: 'Gusano neural', en: 'Neural Worm' }, special: true, color: '#d9660b',
  desc: { es: 'Muy sigiloso: apenas síntomas hasta infectar a la mitad del mundo. Sus "aviones troyanos" vuelan aunque cierren los aeropuertos.', en: 'Very stealthy: no real symptoms until half the world is infected. Its "trojan planes" fly even when airports close.' },
  base: { stealth: 0.55, infectivity: 0.004, heatRes: 0.2, coldRes: 0.2, aridRes: 0.2, drugRes: 0.15 }, free: [], cure: 0.75, sp: { lateKill: 0.35, ignoreAirClosed: true },
};
PATHOGENS.necro = {
  name: { es: 'Virus necro', en: 'Necro Virus' }, special: true, color: '#3b0d1a',
  desc: { es: 'Los muertos vuelven a infectar y cruzan fronteras. Cura más difícil.', en: 'The dead rise to infect again and cross borders. Harder to cure.' },
  base: { antiCure: 0.1, land: 0.5 }, free: [], cure: 1.1, sp: { revive: 0.35 },
};
PATHOGENS.simian = {
  name: { es: 'Gripe simia', en: 'Simian Flu' }, special: true, color: '#a9780f',
  desc: { es: 'Cada cierto tiempo salta de especie y gana contagio. La cura arranca antes.', en: 'Periodically jumps species and gains infectivity. The cure starts earlier.' },
  base: { infectivity: 0.015, heatRes: 0.2, coldRes: 0.2, aridRes: 0.2 }, free: [], cure: 1.2, sp: { leapEvery: 55 },
};
PATHOGENS.shadow = {
  name: { es: 'Plaga sombra', en: 'Shadow Plague' }, special: true, color: '#5b2d9e',
  desc: { es: 'Ignora el clima, vuela mejor y se vuelve más letal con los días.', en: 'Ignores climate, flies better and grows deadlier with time.' },
  base: { drugRes: 0.15, antiCure: 0.1, infectivity: 0.03 }, free: [], cure: 1, sp: { noClimate: true, airBoost: 0.35, lethalRamp: 0.00003 },
};
PATHOGENS.xeno = {
  name: { es: 'Cristal alienígena', en: 'Alien Crystal' }, special: true, color: '#2f7d32',
  desc: { es: 'Crece cuanto más se extiende y no entiende de hospitales. La cura es muy lenta.', en: 'Grows the more it spreads and ignores hospitals. The cure is very slow.' },
  base: { infectivity: 0.0, antiCure: 0.2, heatRes: 0.3, coldRes: 0.3, aridRes: 0.3 }, free: [], cure: 0.8, sp: { snowball: 0.7, ignoreHealth: true },
};
export const STANDARD_TYPES: PathogenType[] = ['bacteria', 'virus', 'fungus', 'parasite'];
export const SPECIAL_TYPES: PathogenType[] = ['neural', 'necro', 'simian', 'shadow', 'xeno'];

export interface Level {
  id: number;
  name: Bilingual;
  desc: Bilingual;
  tip: Bilingual;
  type: PathogenType;
  difficulty: Difficulty;
  start: string[] | null; // paises de inicio permitidos (null = cualquiera)
  objective: Objective;
  par: number; // dias para 3 estrellas
  mods?: { cure?: number; detect?: number; measures?: number; points?: number; dna?: number; lmin?: number };
  limit?: number; // limite de dias
}

export const LEVELS: Level[] = [
  {
    id: 1, type: 'virus', difficulty: 'casual', start: null, par: 700,
    name: { es: 'Paciente cero', en: 'Patient Zero' },
    desc: { es: 'Tutorial. Infecta 90 países.', en: 'Tutorial. Infect 90 countries.' },
    tip: { es: 'Haz clic en las burbujas de ADN y compra transmisión por aire y agua.', en: 'Click the DNA bubbles and buy air and water transmission.' },
    objective: { kind: 'countries', n: 90 }, mods: { cure: 0.9 },
  },
  {
    id: 2, type: 'virus', difficulty: 'casual', start: null, par: 850,
    name: { es: 'Gripe estacional', en: 'Seasonal Flu' },
    desc: { es: 'Infecta al 95 % de la humanidad.', en: 'Infect 95% of humanity.' },
    tip: { es: 'Los países cálidos y fríos frenan el contagio: busca resistencias.', en: 'Hot and cold countries slow you down: get resistances.' },
    objective: { kind: 'infectedPct', pct: 95 }, mods: { cure: 1.0, measures: 1.1 },
  },
  {
    id: 3, type: 'bacteria', difficulty: 'normal', start: null, par: 850,
    name: { es: 'Bacteria resistente', en: 'Resistant Bacteria' },
    desc: { es: 'Mata al 35 % de la humanidad.', en: 'Kill 35% of humanity.' },
    tip: { es: 'Contagia primero, mata después. Los síntomas te delatan.', en: 'Spread first, kill later. Symptoms give you away.' },
    objective: { kind: 'deadPct', pct: 35 }, mods: { detect: 1.2, cure: 1.0 },
  },
  {
    id: 4, type: 'parasite', difficulty: 'normal', start: ['ISL', 'NZL', 'MDG', 'CUB'], par: 900,
    name: { es: 'Isla aislada', en: 'Isolated Island' },
    desc: { es: 'Empieza en una isla. Infecta 150 países.', en: 'Start on an island. Infect 150 countries.' },
    tip: { es: 'Sin fronteras terrestres, dependes de aviones y barcos.', en: 'With no land borders, you depend on planes and ships.' },
    objective: { kind: 'countries', n: 150 }, mods: { measures: 1.3, cure: 1.0 },
  },
  {
    id: 5, type: 'fungus', difficulty: 'normal', start: null, par: 1100,
    name: { es: 'Moho silencioso', en: 'Silent Mold' },
    desc: { es: 'Mata al 70 % de la humanidad.', en: 'Kill 70% of humanity.' },
    tip: { es: 'Es lento pero sigiloso: aprovecha esa ventaja.', en: 'It is slow but stealthy: use that edge.' },
    objective: { kind: 'deadPct', pct: 70 }, mods: { cure: 1.1, dna: 0.9 },
  },
  {
    id: 6, type: 'virus', difficulty: 'normal', start: null, par: 1300,
    name: { es: 'Extinción', en: 'Extinction' },
    desc: { es: 'Extingue a la humanidad.', en: 'Wipe out humanity.' },
    tip: { es: 'Necesitarás resistencia a fármacos antes de volverte letal.', en: 'You will need drug resistance before turning lethal.' },
    objective: { kind: 'extinction' }, mods: { cure: 1.05, detect: 1.1, dna: 0.9 },
  },
  {
    id: 7, type: 'bacteria', difficulty: 'brutal', start: null, par: 1100,
    name: { es: 'Mundo en alerta', en: 'World on Alert' },
    desc: { es: 'Mata al 90 %. El mundo reacciona rápido.', en: 'Kill 90%. The world reacts fast.' },
    tip: { es: 'Las naciones ricas cierran todo muy pronto. Evita ser visible.', en: 'Rich nations close everything early. Stay invisible.' },
    objective: { kind: 'deadPct', pct: 90 }, mods: { cure: 1.0, detect: 0.95, measures: 1.1, dna: 0.9 },
  },
  {
    id: 8, type: 'virus', difficulty: 'brutal', start: null, par: 1500,
    name: { es: 'Apocalipsis', en: 'Apocalypse' },
    desc: { es: 'Extingue a la humanidad en brutal con cura acelerada.', en: 'Wipe out humanity on brutal with a faster cure.' },
    tip: { es: 'El último reto. Planifica cada mejora.', en: 'The final challenge. Plan every upgrade.' },
    objective: { kind: 'extinction' }, mods: { cure: 1.15, detect: 0.75, dna: 0.8 },
  },
];

export const SPECIAL_SCENARIOS: Level[] = [
  { id: 101, type: 'neural', difficulty: 'normal', start: null, par: 1100, name: { es: 'Gusano silencioso', en: 'Silent Worm' }, desc: { es: 'Extingue a la humanidad con el gusano neural.', en: 'Wipe out humanity with the neural worm.' }, tip: { es: 'No te delata: hazlo letal solo cuando sea tarde para ellos.', en: 'It does not give you away: go lethal only when it is too late.' }, objective: { kind: 'extinction' }, mods: { cure: 0.7 } },
  { id: 102, type: 'necro', difficulty: 'normal', start: null, par: 600, name: { es: 'Los que no descansan', en: 'The Restless' }, desc: { es: 'Mata al 80 % de la humanidad.', en: 'Kill 80% of humanity.' }, tip: { es: 'Los muertos siguen contagiando: no temas matar rápido.', en: 'The dead keep spreading: do not fear killing fast.' }, objective: { kind: 'deadPct', pct: 80 }, mods: { cure: 1.25 } },
  { id: 103, type: 'simian', difficulty: 'normal', start: null, par: 520, name: { es: 'Salto de especie', en: 'Species Leap' }, desc: { es: 'Mata al 60 % antes de que llegue la cura.', en: 'Kill 60% before the cure arrives.' }, tip: { es: 'La cura empieza temprano. Corre.', en: 'The cure starts early. Run.' }, objective: { kind: 'deadPct', pct: 60 }, mods: { cure: 1.3 } },
  { id: 104, type: 'shadow', difficulty: 'normal', start: null, par: 800, name: { es: 'Noche eterna', en: 'Eternal Night' }, desc: { es: 'Extingue a la humanidad en brutal.', en: 'Wipe out humanity on brutal.' }, tip: { es: 'Sin límites de clima, la letalidad crece sola.', en: 'No climate limits, lethality grows on its own.' }, objective: { kind: 'extinction' }, mods: { cure: 0.95 } },
  { id: 105, type: 'xeno', difficulty: 'brutal', start: null, par: 600, name: { es: 'Cristal', en: 'Crystal' }, desc: { es: 'Transforma el 99 % del mundo (infectado o muerto).', en: 'Transform 99% of the world (infected or dead).' }, tip: { es: 'Crece sobre sí mismo: cuanto más, más rápido.', en: 'It snowballs: the more it has, the faster it goes.' }, objective: { kind: 'infectedPct', pct: 99 }, mods: { cure: 1.1 } },
];

export function objectiveProgress(
  o: Objective, t: { s: number; i: number; d: number; infectedCountries: number }, totalPop: number,
): number {
  switch (o.kind) {
    case 'countries': return Math.min(1, t.infectedCountries / o.n);
    case 'infectedPct': return Math.min(1, ((t.i + t.d) / totalPop) / (o.pct / 100));
    case 'deadPct': return Math.min(1, (t.d / totalPop) / (o.pct / 100));
    case 'extinction': return Math.min(1, 1 - (t.s + t.i) / totalPop);
  }
}

export function stars(level: Level, days: number): number {
  return days <= level.par ? 3 : days <= level.par * 1.4 ? 2 : 1;
}

const INF_CACHE = new Map<number, Level>();
/** Nivel por id: los fijos salen de LEVELS; los de la campana infinita (id >= 14) se generan al vuelo. */
export function levelById(id: number): Level | undefined {
  const fixed = LEVELS.find((l) => l.id === id) ?? SPECIAL_SCENARIOS.find((l) => l.id === id);
  if (fixed) return fixed;
  if (id >= 100) return undefined;
  if (id < FIRST_INFINITE_ID) return undefined;
  let lv = INF_CACHE.get(id);
  if (!lv) { lv = generateProgressiveLevel(id); INF_CACHE.set(id, lv); }
  return lv;
}
