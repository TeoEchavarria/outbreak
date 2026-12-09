// Comprueba que cada nivel de la campana es ganable. Uso: npx vite-node scripts/sim_levels.ts
import { buy, canBuy, collectBubble, newGame, step } from '../src/game/engine';
import { LEVELS } from '../src/game/levels';
import { WORLD as W } from '../src/game/world';

const TRANS = ['contact', 'air1', 'water1', 'insects', 'rodents', 'blood', 'events', 'air2', 'water2', 'birds', 'livestock'];
const ABIL = ['heat1', 'cold1', 'heat2', 'cold2', 'stealth1', 'drug1', 'genetic1', 'drug2', 'genetic2', 'stealth2', 'drug3', 'genetic3', 'mutation'];
const KILL = ['fever', 'nausea', 'pneumonia', 'immunodef', 'hemorrhage', 'coma', 'lungfail', 'necrosis', 'organfail', 'neuro'];
for (const lv of LEVELS) {
  const out: string[] = [];
  for (const [name, kf] of [['sigilo', 0.7], ['temprano', 0.05]] as const) for (const seed of [1, 2, 3]) {
    const start = lv.start ? lv.start[seed % lv.start.length] : ['COL', 'IND', 'USA'][seed - 1];
    const g = newGame(W, { name: 'bot', startId: start, difficulty: 'normal', autoCollect: false, seed, startDate: 0, level: lv.id });
    while (g.status === 'playing' && g.tick < 2500) {
      for (const b of [...g.bubbles]) collectBubble(g, b.id);
      const f = (g.totals.i + g.totals.d) / W.totalPop;
      for (const id of [...TRANS, ...ABIL.slice(0, 5), ...(f > kf ? KILL : []), ...ABIL.slice(5)]) if (canBuy(g, id)) buy(g, id);
      step(g, W);
    }
    out.push(`${name}/${start}: ${g.status === 'won' ? 'GANA' : 'pierde(' + g.reason + ')'} d${g.tick}`);
  }
  console.log(`Nivel ${lv.id} ${lv.name.es.padEnd(20)} par ${lv.par} | ${out.join(' | ')}`);
}
