// Bots reutilizables para los simuladores de plagas especiales.
import { abilitiesFor } from '../src/game/abilities';
import { buy, canBuy, castAbility, collectBubble, newGame, step } from '../src/game/engine';
import { levelById } from '../src/game/levels';
import { next } from '../src/game/rng';
import type { GameState } from '../src/game/types';
import { UPGRADE_BY_ID } from '../src/game/upgrades';
import { WORLD as W } from '../src/game/world';

export const TRANS = ['contact', 'air1', 'water1', 'surfaces', 'insects', 'rodents', 'blood', 'events', 'tourism', 'air2', 'water2', 'cargo', 'sewage', 'birds', 'livestock', 'pets', 'bats', 'migrants', 'transplant'];
export const ABIL = ['heat1', 'cold1', 'arid1', 'stealth1', 'heat2', 'cold2', 'drug1', 'genetic1', 'arid2', 'drug2', 'genetic2', 'stealth2', 'quarantine', 'smuggle', 'drug3', 'genetic3', 'adapt', 'antibiotic', 'mutation'];
export const KILL = ['fever', 'nausea', 'pneumonia', 'immunodef', 'hemorrhage', 'coma', 'lungfail', 'necrosis', 'organfail', 'highfever', 'inflammation', 'cardiac', 'paralysis', 'neuro', 'collapse'];
export const SPECIAL: Record<string, string[]> = {
  neural: ['trojan1', 'breach', 'roamers1', 'aggression', 'hallucinations', 'psychosis', 'control', 'trojan2', 'roamers2', 'brainhemorrhage', 'trojan3', 'transcend'],
  necro: ['horde1', 'reanim1', 'fluids', 'bite', 'horde2', 'reanim2', 'speed1', 'decay1', 'horde3', 'reanim3', 'decay2', 'speed2', 'mummify'],
  simian: ['colonies', 'travel', 'cohesion', 'education', 'logistics', 'migration', 'neurogenesis', 'seafaring', 'primal', 'pathfinders', 'warpaint', 'covert'],
  shadow: ['lair', 'rage', 'therian', 'healing', 'adrenal', 'ritual', 'wing1', 'nightwraith', 'infiltration', 'wing2', 'bloodline', 'fury'],
  xeno: ['lattice', 'lattice2', 'hydrophobic', 'solute', 'meteor', 'align', 'shatter', 'geode', 'bonding', 'bloom', 'shower', 'amplify', 'armageddon'],
};

const popOf = (i: number) => W.countries[i].pop;
export function useAbilities(g: GameState) {
  const cs = g.countries;
  const infected = cs.map((c, i) => (c.i >= 1 ? i : -1)).filter((i) => i >= 0);
  const f0 = (g.totals.i + g.totals.d) / W.totalPop;
  // un jugador listo siembra primero paises pobres y grandes (detectan tarde) y deja los ricos para cuando ya hay mucha infeccion
  const score = (i: number) => popOf(i) * (1.6 - W.countries[i].hc / 100);
  const clean = cs.map((c, i) => (c.i < 0.5 && c.d < 0.5 && c.s >= 1 && (W.countries[i].hc < 62 || f0 > 0.5) ? i : -1)).filter((i) => i >= 0).sort((a, b) => score(b) - score(a));
  const bigInfected = [...infected].sort((a, b) => popOf(b) - popOf(a));
  const f = (g.totals.i + g.totals.d) / W.totalPop;
  for (const a of abilitiesFor(g.pathogen)) {
    if (!g.upgrades.includes(a.needs) || g.tick < (g.abil?.[a.id] ?? 0) || g.points < a.dna) continue;
    // crecer en silencio y usar las habilidades de expansion cuando ya empezo la cura (las colonias/guaridas dan ADN y se montan antes)
    if (!g.cure.started && !['colony', 'lair'].includes(a.id)) continue;
    let target = -1;
    switch (a.id) {
      case 'trojan': case 'travel': case 'flight': case 'meteor': target = clean[0] ?? -1; break;
      case 'horde': target = clean.find((c) => W.landNb[c].some((n) => cs[n].i >= 1)) ?? -1; break;
      case 'reanimate': { let bd = 1e5; for (let i = 0; i < cs.length; i++) if (cs[i].d > bd) { bd = cs[i].d; target = i; } break; }
      case 'colony': case 'lair': if ((g.structs?.length ?? 0) < 4) target = bigInfected.find((c) => !g.structs?.includes(c)) ?? -1; break;
      case 'align': target = bigInfected.find((c) => !(g.boost && g.boost[c] > g.tick)) ?? -1; break;
      case 'rage': if (f > 0.7) target = bigInfected[0] ?? -1; break;
      case 'shatter': if (g.cure.progress > 70) target = bigInfected[0] ?? -1; break;
    }
    if (target >= 0) castAbility(g, W, a.id, target);
  }
}

export function play(levelId: number, seed: number, start: string, mode: 'sin' | 'genes' | 'full', killAt: number, trace = 0) {
  const special = mode !== 'sin';
  const lv = levelById(levelId)!;
  const g = newGame(W, { name: 'bot', startId: start, difficulty: lv.difficulty, autoCollect: false, seed, startDate: 0, level: levelId, pathogen: lv.type });
  const r = { seed: seed * 7 + 3 };
  const sp = special ? SPECIAL[lv.type] ?? [] : [];
  while (g.status === 'playing' && g.tick < 3500) {
    for (const b of [...g.bubbles]) if (next(r) < 0.7) collectBubble(g, b.id);
    if (g.tick % 6 === 0) {
      const f = (g.totals.i + g.totals.d) / W.totalPop;
      const loud = (id: string) => { const u = UPGRADE_BY_ID.get(id)!; return (u.fx.severity ?? 0) > 0 || (u.fx.lethality ?? 0) > 0; };
      const quiet = sp.filter((id) => !loud(id)), noisy = sp.filter((id) => loud(id)); // los genes ruidosos (sintomas) se dejan para cuando ya hay mucha infeccion
      const order = [...TRANS.slice(0, 5), ...quiet.slice(0, 2), ...TRANS.slice(5, 7), ...ABIL.slice(0, 3), ...quiet.slice(2), ...TRANS.slice(7), ...(f > killAt ? [...noisy, ...KILL] : []), ...ABIL.slice(3)];
      for (const id of order) if (canBuy(g, id)) { buy(g, id); break; }
    }
    if (mode === 'full') useAbilities(g);
    step(g, W);
    if (trace && g.tick % trace === 0) console.log(g.tick, 'inf%', (100 * (g.totals.i + g.totals.d) / W.totalPop).toFixed(1), 'dead%', (100 * g.totals.d / W.totalPop).toFixed(1), 'cure', g.cure.progress.toFixed(0), 'aware', g.awareness.toFixed(2), 'vis', g.stats.severity.toFixed(1), 'leth', g.stats.lethality.toFixed(3), 'gen', g.paid ?? 0, 'dna', g.points);
  }
  return { won: g.status === 'won', day: g.tick, reason: g.reason, genes: g.paid ?? 0 };
}
