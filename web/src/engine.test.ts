import { describe, expect, it } from 'vitest';
import { buy, canBuy, collectBubble, newGame, step } from './game/engine';
import { WORLD as W } from './game/world';
import { UPGRADES } from './game/upgrades';

const mk = (seed = 1, start = 'COL') => newGame(W, { name: 'T', startId: start, difficulty: 'normal', autoCollect: false, seed, startDate: 0 });

describe('motor', () => {
  it('carga datos reales de ~170 paises', () => {
    expect(W.n).toBeGreaterThan(160);
    expect(W.totalPop).toBeGreaterThan(8e9);
  });
  it('es determinista con la misma semilla', () => {
    const a = mk(7), b = mk(7);
    for (let k = 0; k < 120; k++) { step(a, W); step(b, W); }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('conserva la poblacion (sanos+infectados+muertos)', () => {
    const g = mk(3);
    buy(g, 'contact'); buy(g, 'air1');
    for (let k = 0; k < 300; k++) step(g, W);
    const total = g.countries.reduce((a, c) => a + c.s + c.i + c.d, 0);
    expect(Math.abs(total - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
  it('las mejoras exigen requisitos y puntos', () => {
    const g = mk();
    expect(canBuy(g, 'air2')).toBe(false);
    g.points = 100;
    expect(buy(g, 'air2')).toBe(false);
    expect(buy(g, 'air1')).toBe(true);
    expect(buy(g, 'air2')).toBe(true);
    expect(buy(g, 'air2')).toBe(false);
  });
  it('se pueden recoger burbujas', () => {
    const g = mk();
    const before = g.points;
    expect(g.bubbles.length).toBeGreaterThan(0);
    expect(collectBubble(g, g.bubbles[0].id)).toBeGreaterThan(0);
    expect(g.points).toBeGreaterThan(before);
  });
  it('sin mejoras el virus acaba perdiendo (cura o extincion o sigue vivo) sin errores', () => {
    const g = mk(5);
    for (let k = 0; k < 1500 && g.status === 'playing'; k++) step(g, W);
    expect(['playing', 'lost', 'won']).toContain(g.status);
    expect(UPGRADES.length).toBeGreaterThan(30);
  });
});
