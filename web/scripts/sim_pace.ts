// Duracion de una partida con un jugador "humano" (pierde burbujas, compra con retraso).
// Uso: npx vite-node scripts/sim_pace.ts
import { buy, canBuy, collectBubble, newGame, step } from '../src/game/engine';
import { next } from '../src/game/rng';
import type { Difficulty } from '../src/game/types';
import { WORLD as W } from '../src/game/world';
import { progressX } from '../src/game/balance';
const SPEND = { early: 0, mid: 0, late: 0 };
const INC = { early: 0, mid: 0, late: 0 };
const DAYS = { early: 0, mid: 0, late: 0 };

const TRANS = ['contact', 'air1', 'water1', 'surfaces', 'insects', 'rodents', 'blood', 'events', 'tourism', 'air2', 'water2', 'cargo', 'sewage', 'birds', 'livestock', 'pets', 'bats', 'migrants', 'transplant'];
const ABIL = ['heat1', 'cold1', 'arid1', 'stealth1', 'heat2', 'cold2', 'drug1', 'genetic1', 'arid2', 'drug2', 'genetic2', 'stealth2', 'quarantine', 'smuggle', 'drug3', 'genetic3', 'adapt', 'antibiotic', 'mutation'];
const KILL = ['fever', 'nausea', 'pneumonia', 'immunodef', 'hemorrhage', 'coma', 'lungfail', 'necrosis', 'organfail', 'highfever', 'inflammation', 'cardiac', 'paralysis', 'neuro', 'collapse'];

function human(diff: Difficulty, seed: number, start: string, killAt: number) {
  const g = newGame(W, { name: 'h', startId: start, difficulty: diff, autoCollect: false, seed, startDate: 0 });
  const r = { seed: seed * 7 + 1 };
  while (g.status === 'playing' && g.tick < 3500) {
    for (const b of [...g.bubbles]) if (next(r) < 0.7) collectBubble(g, b.id);
    if (g.tick % 6 === 0) {
      const f = (g.totals.i + g.totals.d) / W.totalPop;
      const order = [...TRANS.slice(0, 6), ...ABIL.slice(0, 4), ...TRANS.slice(6), ...(f > killAt ? KILL : []), ...ABIL.slice(4)];
      for (const id of order) if (canBuy(g, id)) { const p0 = g.points; buy(g, id); const x = progressX(g.tick, 1000, (g.totals.i + g.totals.d) / W.totalPop, g.cure.progress); SPEND[x < 0.35 ? 'early' : x <= 0.65 ? 'mid' : 'late'] += p0 - g.points; break; }
    }
    const p0 = g.points, x0 = progressX(g.tick, 1000, (g.totals.i + g.totals.d) / W.totalPop, g.cure.progress);
    for (const b of [...g.bubbles]) void b;
    step(g, W);
    const ph = x0 < 0.35 ? 'early' : x0 <= 0.65 ? 'mid' : 'late';
    INC[ph] += Math.max(0, g.points - p0); DAYS[ph]++;
  }
  return { status: g.status, day: g.tick, reason: g.reason, genes: g.paid ?? 0, dna: g.points };
}
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const diff of ['casual', 'normal', 'brutal'] as Difficulty[]) {
  const runs = [];
  for (const [seed, start] of [[1, 'COL'], [2, 'IND'], [3, 'USA'], [4, 'NGA'], [5, 'DEU'], [6, 'BRA']] as const) for (const kill of [0.6, 0.9]) runs.push(human(diff, seed, start, kill));
  const wins = runs.filter((x) => x.status === 'won');
  const rs: Record<string, number> = {}; for (const x of runs) rs[x.status === 'won' ? 'won' : x.reason || x.status] = (rs[x.status === 'won' ? 'won' : x.reason || x.status] ?? 0) + 1;
  console.log(`${diff.padEnd(6)} ${JSON.stringify(rs)} gana ${wins.length}/${runs.length} | dias gana: mediana ${med(wins.map((x) => x.day)) ?? '-'} | dias todos: mediana ${med(runs.map((x) => x.day))} min ${Math.min(...runs.map((x) => x.day))} max ${Math.max(...runs.map((x) => x.day))} | minutos a 1x (1s/dia): ~${(med(runs.map((x) => x.day)) / 60).toFixed(1)} | genes comprados: mediana ${med(runs.map((x) => x.genes))} (min ${Math.min(...runs.map((x) => x.genes))}, max ${Math.max(...runs.map((x) => x.genes))}), ADN sobrante med ${med(runs.map((x) => x.dna))}`);
}

const tot = SPEND.early + SPEND.mid + SPEND.late;
console.log(`gasto de ADN por fase: inicio ${(100 * SPEND.early / tot).toFixed(0)} % · medio ${(100 * SPEND.mid / tot).toFixed(0)} % · final ${(100 * SPEND.late / tot).toFixed(0)} %`);
const ti = INC.early + INC.mid + INC.late;
console.log(`INGRESO de ADN por fase: inicio ${(100 * INC.early / ti).toFixed(0)} % · medio ${(100 * INC.mid / ti).toFixed(0)} % · final ${(100 * INC.late / ti).toFixed(0)} %`);
console.log(`DIAS por fase: ${DAYS.early}/${DAYS.mid}/${DAYS.late} · ADN/dia: ${(INC.early / DAYS.early).toFixed(2)} / ${(INC.mid / DAYS.mid).toFixed(2)} / ${(INC.late / DAYS.late).toFixed(2)}`);
