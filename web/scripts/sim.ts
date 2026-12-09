// Simulacion de balance: bots con distintas estrategias. Uso: npx vite-node scripts/sim.ts
import { buy, canBuy, collectBubble, newGame, step } from '../src/game/engine';
import { WORLD as W } from '../src/game/world';
import type { Difficulty } from '../src/game/types';

const TRANS = ['contact', 'air1', 'water1', 'insects', 'rodents', 'blood', 'events', 'air2', 'water2', 'birds', 'livestock'];
const ABIL = ['heat1', 'cold1', 'heat2', 'cold2', 'stealth1', 'drug1', 'genetic1', 'drug2', 'genetic2', 'stealth2', 'drug3', 'genetic3', 'mutation'];
const KILL = ['fever', 'nausea', 'pneumonia', 'immunodef', 'hemorrhage', 'coma', 'lungfail', 'necrosis', 'organfail', 'neuro'];
const STRATS: Record<string, (infFrac: number, day: number) => string[]> = {
  sigilo: (f) => [...TRANS, ...ABIL.slice(0, 5), ...(f > 0.7 ? KILL : []), ...ABIL.slice(5)],
  sigiloTarde: (f) => [...TRANS, ...ABIL.slice(0, 5), ...(f > 0.9 ? KILL : []), ...ABIL.slice(5)],
  agresivo: () => ['fever', 'pneumonia', 'hemorrhage', 'lungfail', 'organfail', 'cough', ...TRANS, ...ABIL, ...KILL],
  nada: () => [],
};

function run(strat: string, diff: Difficulty, seed: number, start: string) {
  const g = newGame(W, { name: 'bot', startId: start, difficulty: diff, autoCollect: false, seed, startDate: 0 });
  let gathered = g.points, firstCure = -1; const marks: string[] = [];
  while (g.status === 'playing' && g.tick < 3000) {
    for (const b of [...g.bubbles]) gathered += collectBubble(g, b.id);
    const f = (g.totals.i + g.totals.d) / W.totalPop;
    for (const id of STRATS[strat](f, g.tick)) { if (canBuy(g, id)) { buy(g, id); } }
    step(g, W);
    if (firstCure < 0 && g.cure.started) firstCure = g.tick;
    if (g.tick % 100 === 0) marks.push(`${g.tick}:inf${(100 * (g.totals.i + g.totals.d) / W.totalPop).toFixed(0)}%/d${(100 * g.totals.d / W.totalPop).toFixed(0)}%/c${g.cure.progress.toFixed(0)}`);
  }
  return { strat, diff, seed, start, status: g.status, reason: g.reason, day: g.tick, dead: +(100 * g.totals.d / W.totalPop).toFixed(1), cure: +g.cure.progress.toFixed(0), cureStart: firstCure, countries: g.totals.infectedCountries, dna: gathered, bought: g.upgrades.length, marks: marks.join(' ') };
}

const rows = [];
for (const strat of Object.keys(STRATS)) for (const diff of ['casual', 'normal', 'brutal'] as Difficulty[]) for (const [seed, start] of [[1, 'COL'], [2, 'IND'], [3, 'ISL'], [4, 'USA']] as const) rows.push(run(strat, diff, seed, start));
for (const r of rows) console.log(`${r.strat.padEnd(11)} ${r.diff.padEnd(6)} ${r.start} ${r.status.padEnd(5)} ${String(r.reason).padEnd(10)} dia${String(r.day).padStart(5)} muertos${String(r.dead).padStart(6)}% cura${String(r.cure).padStart(4)} ini${String(r.cureStart).padStart(4)} paises${String(r.countries).padStart(4)} dna${String(r.dna).padStart(4)} mejoras${String(r.bought).padStart(3)}`);
console.log('\nEjemplo (sigilo/normal/COL):', rows.find((r) => r.strat === 'sigilo' && r.diff === 'normal')?.marks);
