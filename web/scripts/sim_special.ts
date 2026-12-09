// Compara una partida "humana" de los niveles especiales (9-13): solo estandar, + genes especiales, + genes y habilidades.
// Uso: npx vite-node scripts/sim_special.ts
import { LEVELS } from '../src/game/levels';
import { play } from './bots';
const med = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
console.log('nivel                         | solo estandar           | + genes especiales      | + genes y habilidades');
for (const levelId of [9, 10, 11, 12, 13]) {
  const lv = LEVELS.find((l) => l.id === levelId)!;
  const modes = ['sin', 'genes', 'full'] as const;
  const out: Record<string, { won: number; n: number; days: number[] }> = { sin: { won: 0, n: 0, days: [] }, genes: { won: 0, n: 0, days: [] }, full: { won: 0, n: 0, days: [] } };
  for (const [seed, start] of [[1, 'COL'], [2, 'IND'], [3, 'USA'], [4, 'NGA']] as const) for (const kill of [0.6, 0.9]) {
    for (const m of modes) {
      const r = play(levelId, seed, start, m, kill);
      out[m].n++; if (r.won) out[m].won++; out[m].days.push(r.day);
    }
  }
  const fmt = (o: (typeof out)['sin']) => `${o.won}/${o.n}, dia ${med(o.days)} (~${(med(o.days) / 60).toFixed(1)} min)`;
  console.log(`${String(levelId).padStart(2)} ${lv.name.es.padEnd(24)} ${lv.type.padEnd(7)}| ${fmt(out.sin).padEnd(24)}| ${fmt(out.genes).padEnd(24)}| ${fmt(out.full)}`);
}
