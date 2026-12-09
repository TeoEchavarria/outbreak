import type { CountryData } from './types';

export type Wealth = 'rich' | 'mid' | 'poor';
export type ClimateKind = 'cold' | 'temperate' | 'humid' | 'arid';
export type Social = 'social' | 'average' | 'reserved';
export type Density = 'urban' | 'mixed' | 'rural';
export type Age = 'aged' | 'mid' | 'young';

export interface Traits {
  wealth: Wealth;
  climate: ClimateKind;
  social: Social;
  density: Density;
  age: Age;
  coastal: boolean;
  island: boolean;
  tags: string[];
}


export const ARID = new Set(['DZA', 'LBY', 'EGY', 'SAU', 'MRT', 'MLI', 'NER', 'TCD', 'SDN', 'NAM', 'BWA', 'IRN', 'AFG', 'PAK', 'IRQ', 'YEM', 'OMN', 'ARE', 'QAT', 'KWT', 'JOR', 'SYR', 'TKM', 'UZB', 'SOM', 'ESH', 'DJI', 'ERI', 'MNG', 'ISR', 'TUN', 'MAR', 'AUS', 'KAZ', 'LBN', 'PSE', 'BHR']);

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function traitsOf(c: CountryData): Traits {
  const wealth: Wealth = c.gdp >= 25000 && c.hc >= 70 ? 'rich' : c.gdp < 4500 || c.hc < 35 ? 'poor' : 'mid';
  const lat = Math.abs(c.lat);
  const climate: ClimateKind = ARID.has(c.id) ? 'arid' : c.temp <= 30 || lat > 55 ? 'cold' : c.temp >= 70 && lat < 25 ? 'humid' : 'temperate';
  const dens = c.pop / Math.max(1, c.area);
  const s = 0.45 * clamp((Math.log10(Math.max(1, dens)) - 0.8) / 1.6) + 0.3 * (c.urban / 100) + 0.25 * clamp(Math.log10((c.air / c.pop) * 100 + 1) / 1.5);
  const social: Social = s > 0.62 ? 'social' : s < 0.38 ? 'reserved' : 'average';
  const density: Density = c.urban >= 75 ? 'urban' : c.urban <= 40 ? 'rural' : 'mixed';
  const island = c.borders.length === 0;
  const age: Age = c.life >= 76 ? 'aged' : c.life < 66 ? 'young' : 'mid';
  const tags: string[] = [wealth, climate, social, density];
  if (age !== 'mid') tags.push(age);
  if (island) tags.push('island'); else if (!c.landlocked) tags.push('coastal'); else tags.push('landlocked');
  return { wealth, climate, social, density, age, coastal: !c.landlocked, island, tags };
}

export const TRAIT_LABEL: Record<string, { icon: string; es: string; en: string; tone: 'g' | 'r' | 'y' | 'b' | '' }> = {
  rich: { icon: '💰', es: 'Rico', en: 'Wealthy', tone: 'y' },
  mid: { icon: '⚖️', es: 'Ingreso medio', en: 'Middle income', tone: '' },
  poor: { icon: '🪙', es: 'Pobre', en: 'Poor', tone: 'r' },
  cold: { icon: '❄️', es: 'Frío', en: 'Cold', tone: 'b' },
  temperate: { icon: '🌤️', es: 'Templado', en: 'Temperate', tone: 'g' },
  humid: { icon: '🌴', es: 'Cálido húmedo', en: 'Hot & humid', tone: 'y' },
  arid: { icon: '🏜️', es: 'Árido', en: 'Arid', tone: 'y' },
  social: { icon: '🎉', es: 'Sociable', en: 'Sociable', tone: 'r' },
  average: { icon: '🙂', es: 'Trato normal', en: 'Average social', tone: '' },
  reserved: { icon: '🕶️', es: 'Esquivo', en: 'Reserved', tone: 'b' },
  urban: { icon: '🏙️', es: 'Urbano', en: 'Urban', tone: '' },
  mixed: { icon: '🏘️', es: 'Mixto', en: 'Mixed', tone: '' },
  rural: { icon: '🌾', es: 'Rural', en: 'Rural', tone: '' },
  island: { icon: '🏝️', es: 'Isla', en: 'Island', tone: 'b' },
  coastal: { icon: '⚓', es: 'Costero', en: 'Coastal', tone: '' },
  landlocked: { icon: '⛰️', es: 'Sin mar', en: 'Landlocked', tone: '' },
  aged: { icon: '👴', es: 'Envejecido', en: 'Aging', tone: 'b' },
  young: { icon: '🧒', es: 'Joven', en: 'Young', tone: 'g' },
};

/** Afinidad (0.15..2.2) de cada canal de contagio segun la personalidad del pais. */
export function affinities(t: Traits): { water: number; vector: number; animal: number; crowd: number; medical: number; airborne: number } {
  const w = (t.climate === 'humid' ? 0.7 : t.climate === 'arid' ? -0.45 : 0) + (t.wealth === 'poor' ? 0.3 : t.wealth === 'rich' ? -0.2 : 0) + (t.coastal ? 0.1 : 0);
  const ab = (t.climate === 'arid' ? 0.8 : t.climate === 'humid' ? -0.25 : t.climate === 'cold' ? 0.1 : 0) + (t.social === 'social' ? 0.3 : t.social === 'reserved' ? -0.2 : 0) + (t.density === 'urban' ? 0.15 : 0);
  const v = (t.climate === 'humid' ? 0.8 : t.climate === 'arid' ? -0.5 : t.climate === 'cold' ? -0.7 : 0) + (t.wealth === 'poor' ? 0.3 : 0);
  const a = (t.density === 'rural' ? 0.5 : t.density === 'urban' ? -0.3 : 0) + (t.wealth === 'poor' ? 0.4 : t.wealth === 'rich' ? -0.2 : 0);
  const c = (t.social === 'social' ? 0.6 : t.social === 'reserved' ? -0.5 : 0) + (t.density === 'urban' ? 0.4 : t.density === 'rural' ? -0.3 : 0);
  const m = t.wealth === 'rich' ? 0.6 : t.wealth === 'mid' ? 0.2 : -0.2;
  const f = (x: number) => clamp(1 + x, 0.15, 2.2);
  return { water: f(w), vector: f(v), animal: f(a), crowd: f(c), medical: f(m), airborne: f(ab) };
}

export const CHANNEL_HINT: Record<string, { es: string; en: string }> = {
  water: { es: 'países húmedos y pobres', en: 'humid and poor countries' },
  airborne: { es: 'países áridos y sociables', en: 'arid and sociable countries' },
  vector: { es: 'cálidos húmedos', en: 'hot-humid countries' },
  animal: { es: 'rurales y pobres', en: 'rural and poor countries' },
  crowd: { es: 'sociables y urbanos', en: 'sociable and urban countries' },
  medical: { es: 'países ricos', en: 'wealthy countries' },
  heatRes: { es: 'cálidos', en: 'hot countries' },
  coldRes: { es: 'fríos', en: 'cold countries' },
  aridRes: { es: 'áridos', en: 'arid countries' },
};

/** Colores base del mapa segun el clima del pais (la leyenda los explica). */
export const CLIMATE_RGB: Record<ClimateKind, [number, number, number]> = {
  humid: [40, 112, 58],
  temperate: [126, 164, 74],
  arid: [210, 186, 128],
  cold: [138, 158, 170],
};

// ---- afinidades de sintomas por familia y pistas "mas/menos eficaz en" ----
import { FAMILY_OF } from './families';
import type { Upgrade } from './types';

/** Peso de cada rasgo del pais sobre los sintomas de una familia (1 + suma, limitado a 0.5-1.8). */
export const FAMILY_W: Record<string, Record<string, number>> = {
  s_resp: { cold: 0.35, urban: 0.25, aged: 0.3, humid: -0.1, young: -0.15, rural: -0.15 },
  s_fever: { humid: 0.4, poor: 0.3, arid: -0.2, rich: -0.15, cold: -0.15 },
  s_digest: { poor: 0.45, humid: 0.35, rich: -0.3, cold: -0.15 },
  s_neuro: { aged: 0.35, social: 0.2, urban: 0.1, young: -0.2, reserved: -0.15 },
  s_cardio: { aged: 0.45, rich: 0.2, young: -0.3, poor: -0.1 },
  s_immune: { poor: 0.5, young: 0.1, rich: -0.3 },
};

export function familyAff(fam: string, t: Traits): number {
  const w = FAMILY_W[fam];
  if (!w) return 1;
  let x = 1;
  for (const tag of t.tags) x += w[tag] ?? 0;
  return Math.min(1.8, Math.max(0.5, x));
}
export const geneFamilyW = (id: string) => FAMILY_W[FAMILY_OF[id] ?? ''];

/** Rasgos donde rinde mejor / peor cada efecto (canales de contagio y habilidades). */
export const EFFECT_TAGS: Record<string, { best?: string[]; worst?: string[] }> = {
  water: { best: ['humid', 'poor'], worst: ['rich', 'arid'] },
  vector: { best: ['humid'], worst: ['cold', 'arid'] },
  animal: { best: ['rural', 'poor'], worst: ['urban', 'rich'] },
  crowd: { best: ['social', 'urban'], worst: ['reserved', 'rural'] },
  medical: { best: ['rich'], worst: ['poor'] },
  airborne: { best: ['arid', 'social'], worst: ['humid', 'reserved'] },
  heatRes: { best: ['humid'] },
  coldRes: { best: ['cold'] },
  aridRes: { best: ['arid'] },
  lethality: { best: ['poor'], worst: ['rich'] }, // sistemas de salud debiles matan mas
  severity: { worst: ['rich', 'social'] }, // mas visibles: los ricos y sociables detectan antes
  stealth: { best: ['rich'] }, // vigilancia fuerte
  evade: { best: ['rich'] }, // muchas medidas sanitarias que esquivar
  smuggle: { best: ['rich'] }, // cierran fronteras con mas frecuencia
  drugRes: { best: ['rich'] }, // investigan mas la cura
  antiCure: { best: ['rich'] },
};

/** Pistas de un gen: rasgos donde funciona mejor y peor. */
export function geneHint(up: Upgrade): { best: string[]; worst: string[] } {
  const best = new Map<string, number>(), worst = new Map<string, number>();
  const add = (m: Map<string, number>, tag: string, w: number) => m.set(tag, (m.get(tag) ?? 0) + w);
  const fw = geneFamilyW(up.id);
  if (fw) for (const [tag, w] of Object.entries(fw)) { if (w >= 0.2) add(best, tag, w); else if (w <= -0.15) add(worst, tag, -w); }
  for (const k of Object.keys(up.fx)) {
    const e = EFFECT_TAGS[k];
    if (!e) continue;
    for (const tag of e.best ?? []) add(best, tag, 0.3);
    for (const tag of e.worst ?? []) add(worst, tag, 0.3);
  }
  for (const tag of [...best.keys()]) if (worst.has(tag)) { best.delete(tag); worst.delete(tag); } // efectos opuestos se anulan
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map((e) => e[0]);
  return { best: top(best), worst: top(worst) };
}
