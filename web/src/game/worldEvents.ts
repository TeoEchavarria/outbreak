// Eventos del mundo (acoplados a las cualidades del patogeno) y tarjetas de decision global (nunca ventaja pura).
import type { Effects } from './types';

export interface Mods { spread: number; clean: number; air: number; sea: number; cure: number; detect: number; measures: number }
export const NEUTRAL: Mods = { spread: 1, clean: 1, air: 1, sea: 1, cure: 1, detect: 1, measures: 1 };
export interface ActiveEvent { id: string; until: number; region?: string; mods: Partial<Mods>; kind: 'event' | 'card'; fit?: number }

export const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const;

interface WEvent {
  id: string; scope: 'region' | 'global'; L: number;
  es: string; en: string; // {r} = region
  fit: (v: Effects) => number; // >0 potencia una cualidad que tienes, <0 la penaliza, 0 = neutro (no invertiste)
  up?: Partial<Mods>; down?: Partial<Mods>;
}
export const WORLD_EVENTS: WEvent[] = [
  { id: 'festival', scope: 'region', L: 22, es: 'Festivales y bodas masivas en {r}: el contacto cercano se dispara.', en: 'Mass festivals and weddings in {r}: close contact surges.', fit: (v) => (v.crowd > 0 ? 1 : 0), up: { spread: 1.3 } },
  { id: 'birds', scope: 'region', L: 30, es: 'Migración de aves en {r}: los vectores saltan entre zonas.', en: 'Bird migration across {r}: vectors hop between areas.', fit: (v) => (v.animal > 0 || v.vector > 0 ? 1 : 0), up: { spread: 1.25, air: 1.15 } },
  { id: 'flu', scope: 'region', L: 28, es: 'Temporada de gripe en {r}: los hospitales se llenan y el aire circula.', en: 'Flu season in {r}: hospitals fill up and air carries.', fit: (v) => (v.airborne > 0 ? 1 : 0), up: { spread: 1.2 } },
  { id: 'cold', scope: 'region', L: 35, es: 'Ola de frío en {r}.', en: 'Cold snap across {r}.', fit: (v) => (v.coldRes >= 0.3 ? 1 : -1), up: { spread: 1.15 }, down: { spread: 0.8 } },
  { id: 'heat', scope: 'region', L: 35, es: 'Ola de calor en {r}.', en: 'Heat wave across {r}.', fit: (v) => (v.heatRes >= 0.3 ? 1 : -1), up: { spread: 1.15 }, down: { spread: 0.8 } },
  { id: 'drought', scope: 'region', L: 40, es: 'Sequía en {r}: menos agua compartida y menos contagio por agua.', en: 'Drought in {r}: less shared water, less waterborne spread.', fit: (v) => (v.water > 0 ? -1 : 0), down: { spread: 0.85 } },
  { id: 'airban', scope: 'global', L: 20, es: 'Aerolíneas reducen vuelos por una huelga global.', en: 'Airlines cut flights after a global strike.', fit: (v) => (v.air >= 2 || v.airborne > 0 ? -1 : 0), down: { air: 0.55 } },
  { id: 'portstrike', scope: 'global', L: 20, es: 'Huelga portuaria mundial: los barcos se retrasan.', en: 'Global port strike: ships are delayed.', fit: (v) => (v.sea >= 2 ? -1 : 0), down: { sea: 0.55 } },
  { id: 'science', scope: 'global', L: 25, es: 'Avance científico: los laboratorios comparten datos.', en: 'Scientific breakthrough: labs share data.', fit: () => -1, down: { cure: 1.25 } },
];

export interface Card { id: string; title: { es: string; en: string }; summary: { es: string; en: string }; type: 'tradeoff' | 'pure_penalty'; fx: Partial<Record<keyof Mods, number>> } // fx: variacion fraccional (+0.18 = x1.18)
export interface CardEvent { id: string; headline: { es: string; en: string }; cards: Card[] }

/** Una variacion es buena para el jugador si sube la propagacion/viajes o baja cura, deteccion y medidas. */
export const isGood = (k: keyof Mods, v: number) => (k === 'cure' || k === 'detect' || k === 'measures' ? v < 0 : v > 0);

export function validateCard(c: Card): true {
  const e = Object.entries(c.fx) as [keyof Mods, number][];
  const good = e.some(([k, v]) => isGood(k, v)), bad = e.some(([k, v]) => v !== 0 && !isGood(k, v));
  if (c.type === 'pure_penalty' && (!bad || good)) throw new Error(`pure_penalty ${c.id}: solo penalizaciones`);
  if (c.type === 'tradeoff' && (!good || !bad)) throw new Error(`tradeoff ${c.id}: necesita ventaja y penalizacion`);
  return true;
}

export const CARD_DECK: CardEvent[] = [
  { id: 'summit', headline: { es: 'Cumbre de emergencia: ¿cómo reaccionan los países?', en: 'Emergency summit: how do countries react?' }, cards: [
    { id: 'quarantine', type: 'tradeoff', title: { es: 'Cuarentena aérea', en: 'Air quarantine' }, summary: { es: 'Los vuelos casi paran (menos saltos a países limpios) pero la investigación se acelera.', en: 'Flights nearly stop (fewer jumps to clean countries) but research speeds up.' }, fx: { air: -0.45, clean: 0.0, cure: 0.18, spread: 0.1 } },
    { id: 'openTrade', type: 'tradeoff', title: { es: 'Apertura comercial forzada', en: 'Forced trade opening' }, summary: { es: 'Más viajes hacia países limpios, pero los gobiernos vigilan más.', en: 'More travel into clean countries, but governments watch closer.' }, fx: { clean: 0.25, detect: 0.22, measures: 0.12 } },
    { id: 'logistics', type: 'pure_penalty', title: { es: 'Colapso logístico', en: 'Logistics collapse' }, summary: { es: 'Cae la propagación en zonas activas y la cura avanza algo más rápido. Sin ventajas.', en: 'Spread drops in active zones and the cure advances a bit faster. No upsides.' }, fx: { spread: -0.2, cure: 0.08 } },
  ] },
  { id: 'panic', headline: { es: 'Pánico global y desinformación', en: 'Global panic and misinformation' }, cards: [
    { id: 'lockdown', type: 'pure_penalty', title: { es: 'Confinamientos duros', en: 'Hard lockdowns' }, summary: { es: 'Menos contagio pero medidas y cura suben. Mal menor.', en: 'Less spread but measures and cure rise. Lesser evil.' }, fx: { spread: -0.18, measures: 0.2, cure: 0.1 } },
    { id: 'fake', type: 'tradeoff', title: { es: 'Ola de bulos', en: 'Hoax wave' }, summary: { es: 'La gente ignora las medidas y viaja, pero la detección se dispara.', en: 'People ignore measures and travel, but detection soars.' }, fx: { measures: -0.2, air: 0.2, detect: 0.25 } },
    { id: 'mutate', type: 'tradeoff', title: { es: 'Presión evolutiva', en: 'Evolutionary pressure' }, summary: { es: 'Contagio mayor en zonas activas, pero los laboratorios se centran en tu cepa.', en: 'Higher spread in active zones, but labs focus on your strain.' }, fx: { spread: 0.15, cure: 0.2 } },
  ] },
  { id: 'funding', headline: { es: 'Financiación mundial de la investigación', en: 'Global research funding' }, cards: [
    { id: 'fund', type: 'pure_penalty', title: { es: 'Fondos de emergencia', en: 'Emergency funds' }, summary: { es: 'La cura avanza mucho más rápido. Sin ventajas para ti.', en: 'The cure advances much faster. No upside for you.' }, fx: { cure: 0.25 } },
    { id: 'austerity', type: 'tradeoff', title: { es: 'Recortes sanitarios', en: 'Health cuts' }, summary: { es: 'La cura se frena, pero hay menos controles... y los países reaccionan con cierres.', en: 'The cure slows, but fewer checks... and countries answer with closures.' }, fx: { cure: -0.18, sea: -0.3, air: -0.2 } },
    { id: 'border', type: 'tradeoff', title: { es: 'Corredores humanitarios', en: 'Humanitarian corridors' }, summary: { es: 'Rutas abiertas hacia países limpios, pero la alerta sube.', en: 'Open routes into clean countries, but alert rises.' }, fx: { clean: 0.3, detect: 0.18 } },
  ] },
];

/** Mods agregados por region (los globales se aplican a todas). */
export function regionMods(evs: ActiveEvent[] | undefined, tick: number): { global: Mods; byRegion: Record<string, Mods> } {
  const global = { ...NEUTRAL };
  const byRegion: Record<string, Mods> = {};
  for (const e of evs ?? []) {
    if (e.until <= tick) continue;
    const target = e.region ? (byRegion[e.region] ??= { ...NEUTRAL }) : global;
    for (const [k, v] of Object.entries(e.mods) as [keyof Mods, number][]) target[k] *= v;
  }
  return { global, byRegion };
}
