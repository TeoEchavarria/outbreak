export type Lang = 'es' | 'en';
export type Bilingual = { es: string; en: string };

export interface CountryData {
  id: string; // ISO alpha-3
  m: string; // ISO numeric (id en el mapa)
  name: string;
  es: string;
  pop: number;
  area: number;
  lat: number;
  lng: number;
  borders: string[];
  region: string;
  sub: string;
  flag: string;
  landlocked: boolean;
  marker?: boolean; // pais demasiado pequeno para el mapa: se juega como marcador
  hc: number; // capacidad sanitaria 0-100
  temp: number; // 0 frio .. 100 calido
  urban: number;
  gdp: number;
  air: number; // pasajeros aereos al año
  life: number;
}

/** Efectos acumulables de una mejora genetica. */
export interface Effects {
  infectivity: number; // tasa base diaria de contagio
  air: number; // multiplicador de rutas aereas
  sea: number;
  land: number;
  severity: number; // visibilidad de sintomas
  lethality: number; // tasa diaria de muerte entre infectados
  heatRes: number;
  coldRes: number;
  drugRes: number;
  antiCure: number;
  stealth: number; // reduce la visibilidad de los sintomas
  water: number; // canales de contagio con afinidad por personalidad de pais
  vector: number;
  animal: number;
  crowd: number;
  medical: number;
  airborne: number;
  aridRes: number;
  evade: number; // reduce el efecto de las medidas sanitarias
  smuggle: number; // filtra por fronteras cerradas
  mutRate: number; // probabilidad diaria extra de mutacion
  abilPower: number; // fuerza de las habilidades activas
  abilCd: number; // dias de enfriamiento que se restan a las habilidades
  revive: number; // fraccion extra de muertos que reanima
  structDna: number; // ADN diario extra por colonia/guarida
  structBoost: number; // contagio local extra donde hay colonia/guarida
  bubbleBonus: number; // ADN extra por burbuja roja
  cureBubble: number; // >0: las burbujas azules de la cura dan ADN
  refundBonus: number; // reembolso extra al devolver un gen
}

export type UpgradeCat = 'transmission' | 'symptom' | 'ability' | 'special';

export interface Upgrade {
  id: string;
  cat: UpgradeCat;
  cost: number;
  requires: string[];
  fx: Partial<Effects>;
  name: Bilingual;
  desc: Bilingual;
  only?: string; // solo disponible para ese tipo de patogeno (arboles especiales)
}

export type Difficulty = 'casual' | 'normal' | 'brutal';

export interface CState {
  s: number; // sanos
  i: number; // infectados
  d: number; // muertos
  detected: boolean;
  measures: number; // 0..1 intensidad de las medidas sanitarias
  airClosed: boolean;
  seaClosed: boolean;
  landClosed: boolean;
  airUntil: number; // dia en que toca reevaluar el cierre
  seaUntil: number;
  landUntil: number;
  airCool: number; // dia hasta el que no vuelve a cerrar
  seaCool: number;
  landCool: number;
  first: number; // dia del primer caso (-1 si no hay)
}

export interface NewsItem {
  t: number;
  k: string;
  p: Record<string, string | number>;
}

export interface Bubble {
  id: number;
  c: number; // indice de pais
  ox: number;
  oy: number;
  value: number;
  kind?: 'cure'; // burbuja azul: la trae un avion de la cura
  auto?: boolean; // recoleccion automatica: se ve en el mapa y revienta sola
  born: number;
  ttl: number;
}

export interface Route {
  id: number;
  from: number;
  to: number;
  kind: 'air' | 'sea' | 'land';
  t: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface Totals {
  s: number;
  i: number;
  d: number;
  infectedCountries: number;
  detectedCountries: number;
}

export interface GameState {
  v: 3;
  seed: number; // estado del PRNG
  tick: number;
  startDate: number; // ms epoch
  difficulty: Difficulty;
  autoCollect: boolean;
  startId: string;
  name: string;
  upgrades: string[];
  points: number;
  stats: Effects;
  countries: CState[];
  cure: { started: boolean; progress: number; rate: number; startTick: number };
  awareness: number;
  totals: Totals;
  status: Status;
  reason: '' | 'cure' | 'extinct' | 'eradicated' | 'objective' | 'time';
  score: number;
  news: NewsItem[];
  bubbles: Bubble[];
  routes: Route[];
  history: { t: number; i: number; d: number; cure: number }[];
  nextId: number;
  dnaAcc?: number; // acumulador de ADN pasivo
  dnaRate?: number; // ADN pasivo esperado por dia
  dnaPassive?: number; // total de ADN pasivo entregado
  dnaLast?: { tick: number; n: number }; // ultimo logro que dio ADN
  pops?: { id: number; c: number; ox: number; oy: number; value: number; kind?: 'cure' }[]; // burbujas que reventaron solas este dia
  sandbox?: boolean; // sesion de laboratorio: sin guardado ni final de partida
  labReveal?: boolean; // laboratorio: mostrar todo el arbol de genes
  cureFlights?: { id: number; from: number; to: number; t: number; arrive: number }[]; // aviones azules de la cura en vuelo
  abil?: Record<string, number>; // dia en que cada habilidad vuelve a estar lista
  structs?: number[]; // paises con colonia/guarida
  boost?: Record<number, number>; // paises con alineacion cristalina hasta el dia
  mutated?: Record<string, number>; // sintomas mutados gratis (id -> dia)
  involutions?: number; // involuciones forzadas (encarecen la siguiente)
  mutCool?: Record<string, number>; // sintomas involucionados: no vuelven a mutar hasta este dia
  spent?: Record<string, number>; // ADN pagado por cada gen (para devolverlo)
  paid?: number; // genes comprados (sube el coste de los siguientes)
  evs?: import('./worldEvents').ActiveEvent[]; // eventos del mundo y tarjetas activas
  evLast?: number; // dia del ultimo evento
  jumps?: Record<string, number>; // saltos recientes por foco y tipo (a|air...) para el decaimiento
  intel?: number; // dia hasta el que dura el reconocimiento (informacion exacta de cura y medidas)
  pulse?: { kind: 'surge' | 'latent'; u: number }; // pulso temporal con decaimiento (trade-off)
  card?: { deck: number }; // decision global pendiente (pausa el juego)
  flags: Record<string, number>;
  daily?: { inf: number; dead: number };
  level: number; // 0 = partida libre
  pathogen: string;
  baseFx: Partial<Effects>;
  params: { cure: number; detect: number; measures: number; dna: number; score: number };
}
