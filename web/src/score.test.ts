import { describe, expect, it } from 'vitest';
import { scoreOf, type ScoreIn } from './game/score';

const base: ScoreIn = { won: true, difficulty: 'normal', chapter: 3, days: 900, par: 900, cure: 50, genes: 26, deadFrac: 0.5, infFrac: 1 };
describe('puntaje competitivo', () => {
  it('derrota = 0', () => expect(scoreOf({ ...base, won: false })).toBe(0));
  it('mas dificil, mas rapido, menos cura y menos genes dan mas puntos', () => {
    const s = scoreOf(base);
    expect(scoreOf({ ...base, difficulty: 'brutal' })).toBeGreaterThan(s);
    expect(scoreOf({ ...base, days: 700 })).toBeGreaterThan(s);
    expect(scoreOf({ ...base, cure: 10 })).toBeGreaterThan(s);
    expect(scoreOf({ ...base, genes: 20 })).toBeGreaterThan(s);
    expect(scoreOf({ ...base, chapter: 15 })).toBeGreaterThan(s);
  });
  it('el factor de par tiene tope (no premia correr sin limite)', () => {
    expect(scoreOf({ ...base, days: 100 })).toBe(scoreOf({ ...base, days: 50 }));
    expect(scoreOf({ ...base, days: 5000 })).toBe(scoreOf({ ...base, days: 9000 }));
  });
});
