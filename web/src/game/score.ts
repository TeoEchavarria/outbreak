// Puntaje competitivo: Score = Base x Dif x Par x Margen x Eficiencia (solo si se gana; derrota = 0).
import type { Difficulty } from './types';

export const DIFF_MULT: Record<Difficulty, number> = { casual: 1, normal: 2.5, brutal: 5 };
export const GENES_TARGET = 26;

export interface ScoreIn {
  won: boolean; difficulty: Difficulty; chapter: number; // capitulo (0 = partida libre)
  days: number; par: number; cure: number; genes: number;
  deadFrac: number; infFrac: number;
}

export const parFactor = (par: number, days: number) => Math.max(0.6, Math.min(1.5, par / Math.max(1, days)));
export const marginFactor = (cure: number) => 1 + (100 - Math.max(0, Math.min(100, cure))) / 200;
export const efficiencyFactor = (genes: number) => Math.max(0.8, Math.min(1.3, 1 + 0.02 * (GENES_TARGET - genes)));
export const chapterMult = (chapter: number) => (chapter > 8 ? 1 + 0.08 * (chapter - 9) : 1);

export function scoreOf(i: ScoreIn): number {
  if (!i.won) return 0;
  const base = 1000 + 4000 * i.deadFrac + 1500 * i.infFrac;
  return Math.round(base * DIFF_MULT[i.difficulty] * chapterMult(i.chapter) * parFactor(i.par, i.days) * marginFactor(i.cure) * efficiencyFactor(i.genes));
}
