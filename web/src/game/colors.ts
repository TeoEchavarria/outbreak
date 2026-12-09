import type { GameState } from './types';
import { BASE_COLOR } from './geo';
import { WORLD as W } from './world';

export type RGB = [number, number, number];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
export const INFECTED: RGB = [214, 24, 44];
export const DEAD: RGB = [92, 22, 38]; // granate apagado: nunca negro, para no perder fronteras ni identidad del pais
export const SHIELD: RGB = [70, 150, 255];
export const NO_DATA: RGB = [110, 120, 118];
export type Layer = 'infection' | 'response' | 'wealth';
export const WEALTH_RGB: Record<'rich' | 'mid' | 'poor', RGB> = { rich: [236, 196, 72], mid: [168, 158, 112], poor: [170, 84, 62] };

/** Color de un pais en partida (infeccion o capa de respuesta). */
export function countryColor(idx: number, game: GameState, layer: Layer): RGB {
  if (idx < 0) return NO_DATA;
  if (layer === 'wealth') return WEALTH_RGB[W.traits[idx].wealth];
  const base = BASE_COLOR[idx];
  const c = game.countries[idx];
  if (layer === 'response') { const m = game.sandbox || game.tick < (game.intel ?? 0) ? c.measures : Math.round(c.measures * 2) / 2; return mix(mix(base, [50, 60, 70], 0.55), SHIELD, m * 0.9); } // sin reconocimiento solo se ven 3 niveles
  const inf = c.i + c.d;
  if (inf < 0.5) return base;
  const f = inf / W.countries[idx].pop;
  const t = Math.min(1, Math.pow(f, 0.3) * 1.2);
  const deadShare = Math.pow(c.d / inf, 0.8);
  // el pais conserva parte de su color base (identidad) y se tine de rojo; los muertos lo apagan sin llegar a negro
  const tint = mix(INFECTED, DEAD, deadShare * 0.85);
  return mix(base, tint, Math.min(0.82, t * 0.82));
}

/** Pais no habilitado como inicio: gris oscuro desaturado (solo los habilitados quedan pintados). */
export const LOCKED: RGB = [64, 66, 70];
