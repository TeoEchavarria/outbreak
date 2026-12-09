// Tasa de victoria del bot "humano" en niveles de la campana infinita (debe bajar al subir k).
// Uso: npx vite-node scripts/sim_infinite.ts
import { buy, canBuy, collectBubble, newGame, step } from '../src/game/engine';
import { levelById } from '../src/game/levels';
import { FIRST_INFINITE_ID } from '../src/game/progressive';
import { next } from '../src/game/rng';
import { WORLD as W } from '../src/game/world';

const ORDER = ['contact', 'air1', 'water1', 'surfaces', 'insects', 'rodents', 'heat1', 'cold1', 'stealth1', 'blood', 'events', 'tourism', 'air2', 'water2', 'heat2', 'cold2', 'stealth2', 'cargo', 'birds', 'drug1', 'genetic1', 'fever', 'nausea', 'pneumonia', 'immunodef', 'hemorrhage', 'coma', 'lungfail', 'necrosis', 'organfail', 'cardiac', 'collapse'];
for (const k of [1, 3, 6, 10, 15]) {
  const id = FIRST_INFINITE_ID + k - 1, lv = levelById(id)!;
  let won = 0, days = 0; const N = 12;
  for (let s = 0; s < N; s++) {
    const g = newGame(W, { name: 'b', startId: ['COL', 'IND', 'USA', 'NGA'][s % 4], difficulty: lv.difficulty, autoCollect: false, seed: s + 1, startDate: 0, level: id, pathogen: lv.type });
    const r = { seed: s * 7 + 1 };
    while (g.status === 'playing' && g.tick < 3000) {
      for (const b of [...g.bubbles]) if (next(r) < 0.7) collectBubble(g, b.id);
      if (g.tick % 6 === 0) { for (const u of ORDER) if (canBuy(g, u)) { buy(g, u); break; } }
      if (g.card) g.card = undefined;
      step(g, W);
    }
    if (g.status === 'won') won++;
    days += g.tick;
  }
  console.log(`k=${k} (${lv.type}, ${lv.difficulty}, obj ${lv.objective.kind}) gana ${won}/${N}, dias medios ${Math.round(days / N)}`);
}
