import type { GameState } from './types';
import { WORLD as W } from './world';

export type Group = 'clean' | 'active' | 'collapsed';
export interface Intel { clean: number[]; active: number[]; collapsed: number[] }

/** Estado de cada pais: sin infectar, activo (infeccion en curso) o colapsado (sin poblacion viva). */
export function countryGroup(g: GameState, i: number): Group {
  const c = g.countries[i];
  if (c.s + c.i < 1) return 'collapsed';
  return c.i + c.d >= 1 ? 'active' : 'clean';
}

/** Resumen para orientar la decision: listas ordenadas por poblacion (los mayores primero). */
export function worldSummary(g: GameState): Intel {
  const out: Intel = { clean: [], active: [], collapsed: [] };
  for (let i = 0; i < W.n; i++) out[countryGroup(g, i)].push(i);
  for (const k of ['clean', 'active', 'collapsed'] as Group[]) out[k].sort((a, b) => W.countries[b].pop - W.countries[a].pop);
  return out;
}
