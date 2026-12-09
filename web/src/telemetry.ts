import type { GameState } from './game/types';

/** Resumen anonimo de una partida terminada para observar la jugabilidad (sin nombre ni datos personales). */
export interface Telemetry {
  v: 1; level: number; mode: string; diff: string; start: string; won: boolean; reason: string;
  days: number; score: number; stars: number; cure: number; aware: number;
  infPct: number; deadPct: number; infCountries: number;
  genes: string[]; mutated: string[]; involutions: number; dnaLeft: number; dnaPassive: number;
  flags: Record<string, number>; curve: [number, number, number, number][]; // [dia, %inf, %muertos, %cura]
  lang: string; seed?: number;
}

export function buildTelemetry(g: GameState, stars: number, lang: string): Telemetry {
  const t = g.totals, pop = Math.max(1, t.s + t.i + t.d);
  const h = g.history, step = Math.max(1, Math.ceil(h.length / 40));
  const curve = h.filter((_, i) => i % step === 0 || i === h.length - 1).map((x) => [x.t, +(100 * x.i / pop).toFixed(2), +(100 * x.d / pop).toFixed(2), +x.cure.toFixed(1)] as [number, number, number, number]);
  return {
    v: 1, level: g.level, mode: g.pathogen, diff: g.difficulty, start: g.startId, won: g.status === 'won', reason: g.reason,
    days: g.tick, score: Math.round(g.score), stars, cure: +g.cure.progress.toFixed(1), aware: +g.awareness.toFixed(2),
    infPct: +(100 * t.i / pop).toFixed(2), deadPct: +(100 * t.d / pop).toFixed(2), infCountries: g.countries.filter((c) => c.i >= 0.5).length,
    genes: g.upgrades, mutated: Object.keys(g.mutated ?? {}), involutions: g.involutions ?? 0, dnaLeft: g.points, dnaPassive: Math.round(g.dnaPassive ?? 0),
    flags: g.flags, curve, lang,
  };
}
