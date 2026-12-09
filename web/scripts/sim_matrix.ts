// Matriz de jugabilidad: tipos de plaga x dificultad x estrategia x semillas (inicios aleatorios).
// Uso: npx vite-node scripts/sim_matrix.ts [semillas por celda]
import { ABIL, KILL, SPECIAL, TRANS, useAbilities } from './bots';
import { buy, canBuy, collectBubble, newGame, step } from '../src/game/engine';
import { PATHOGENS, type PathogenType } from '../src/game/levels';
import { next } from '../src/game/rng';
import type { Difficulty } from '../src/game/types';
import { UPGRADE_BY_ID } from '../src/game/upgrades';
import { WORLD as W } from '../src/game/world';

type Strat = 'contagio' | 'letal' | 'sigilo' | 'mixto';
const STRATS: Strat[] = ['contagio', 'letal', 'sigilo', 'mixto'];
const STARTS = ['COL', 'IND', 'USA', 'NGA', 'DEU', 'BRA', 'CHN', 'RUS', 'EGY', 'AUS', 'JPN', 'ZAF'];

function orderFor(type: PathogenType, strat: Strat, f: number, g: { upgrades: string[] }): string[] {
  const sp = SPECIAL[type] ?? [];
  const loud = (id: string) => { const u = UPGRADE_BY_ID.get(id); return !!u && ((u.fx.severity ?? 0) > 0 || (u.fx.lethality ?? 0) > 0); };
  const quiet = sp.filter((i) => !loud(i)), noisy = sp.filter(loud);
  const STEALTH = ['stealth1', 'stealth2', 'drug1', 'genetic1', 'quarantine', 'smuggle'];
  const killAt = strat === 'letal' ? 0 : strat === 'contagio' ? 0.85 : strat === 'sigilo' ? 0.7 : 0.45;
  const kill = f >= killAt ? [...noisy, ...KILL] : [];
  const open = strat === 'sigilo' ? [...STEALTH.slice(0, 2), ...TRANS.slice(0, 6)] : strat === 'letal' ? [...KILL.slice(0, 3), ...TRANS.slice(0, 4)] : TRANS.slice(0, 6);
  void g;
  return [...open, ...quiet.slice(0, 2), ...ABIL.slice(0, 3), ...quiet.slice(2), ...TRANS.slice(6), ...kill, ...ABIL.slice(3)];
}

function run(type: PathogenType, diff: Difficulty, strat: Strat, seed: number) {
  const start = STARTS[(seed * 5 + type.length) % STARTS.length];
  const g = newGame(W, { name: 'b', startId: start, difficulty: diff, autoCollect: false, seed: seed * 101 + 7, startDate: 0, pathogen: type });
  const r = { seed: seed * 13 + 5 };
  while (g.status === 'playing' && g.tick < 3500) {
    for (const b of [...g.bubbles]) if (next(r) < 0.7) collectBubble(g, b.id);
    if (g.card) { g.card = undefined; }
    if (g.tick % 6 === 0) { const f = (g.totals.i + g.totals.d) / W.totalPop; for (const id of orderFor(type, strat, f, g)) if (canBuy(g, id)) { buy(g, id); break; } }
    if (PATHOGENS[type].special) useAbilities(g);
    step(g, W);
  }
  return { won: g.status === 'won', day: g.tick, reason: g.reason || (g.status === 'playing' ? 'timeout' : g.status), genes: g.paid ?? 0 };
}
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const N = Number(process.argv[2] ?? 6);
const types = Object.keys(PATHOGENS) as PathogenType[];
console.log('tipo      dif     | ' + STRATS.map((s) => s.padEnd(22)).join('| '));
for (const t of types) for (const d of ['casual', 'normal', 'brutal'] as Difficulty[]) {
  const cells = STRATS.map((s) => {
    const rs = Array.from({ length: N }, (_, i) => run(t, d, s, i + 1));
    const w = rs.filter((x) => x.won);
    const loss: Record<string, number> = {}; for (const x of rs) if (!x.won) loss[x.reason] = (loss[x.reason] ?? 0) + 1;
    return `${w.length}/${N} d${med(rs.map((x) => x.day))} ${(med(rs.map((x) => x.day)) / 60).toFixed(0)}m ${Object.entries(loss).map(([k, v]) => k[0] + v).join('')}`.padEnd(22);
  });
  console.log(`${t.padEnd(9)} ${d.padEnd(7)} | ${cells.join('| ')}`);
}
