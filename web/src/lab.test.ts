import { describe, expect, it } from 'vitest';
import { labApply, labBuyAll, labClearGenes, labSpawn, newGame, step } from './game/engine';
import { UPGRADES } from './game/upgrades';
import { WORLD as W } from './game/world';

const mk = (pathogen: 'virus' | 'neural' = 'virus') => newGame(W, { name: 'Lab', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 3, startDate: 0, pathogen });

describe('laboratorio', () => {
  it('fija infectados, muertos y cura a los porcentajes pedidos (y conserva la poblacion)', () => {
    const g = mk(); g.sandbox = true;
    labApply(g, W, { infected: 40, dead: 10, cure: 55 });
    const fi = g.totals.i / W.totalPop, fd = g.totals.d / W.totalPop;
    expect(fi).toBeGreaterThan(0.25); expect(fi).toBeLessThan(0.6);
    expect(fd).toBeGreaterThan(0.05); expect(fd).toBeLessThan(0.16);
    expect(g.cure.progress).toBe(55); expect(g.cure.started).toBe(true);
    const total = g.countries.reduce((s, c) => s + c.s + c.i + c.d, 0);
    expect(Math.abs(total - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
  it('los cierres, la deteccion y las medidas siguen los porcentajes', () => {
    const g = mk();
    labApply(g, W, { airClosed: 50, detected: 80, measures: 60 });
    const ac = g.countries.filter((c) => c.airClosed).length / W.n, dt = g.countries.filter((c) => c.detected).length / W.n;
    expect(ac).toBeGreaterThan(0.35); expect(ac).toBeLessThan(0.65);
    expect(dt).toBeGreaterThan(0.65); expect(dt).toBeLessThan(0.95);
    labApply(g, W, { airClosed: 0 });
    expect(g.countries.some((c) => c.airClosed)).toBe(false);
  });
  it('comprar todo da todos los genes del tipo (y solo los del tipo)', () => {
    const g = mk('neural'); labBuyAll(g);
    const mine = UPGRADES.filter((u) => !u.only || u.only === 'neural').length;
    expect(g.upgrades.length).toBeGreaterThanOrEqual(mine);
    expect(g.upgrades).toContain('trojan1');
    expect(g.upgrades).not.toContain('horde1');
    labClearGenes(g);
    expect(g.upgrades).not.toContain('trojan1');
  });
  it('genera burbujas rojas y azules, aviones de la cura y noticias', () => {
    const g = mk(); labApply(g, W, { infected: 30 });
    const b0 = g.bubbles.length;
    labSpawn(g, W, 'bubbles'); labSpawn(g, W, 'cure'); labSpawn(g, W, 'planes'); labSpawn(g, W, 'news');
    expect(g.bubbles.length).toBe(b0 + 13);
    expect(g.bubbles.filter((b) => b.kind === 'cure').length).toBe(5);
    expect(g.cureFlights!.length).toBe(6);
  });
  it('una sesion de laboratorio nunca termina sola', () => {
    const g = mk(); g.sandbox = true; labApply(g, W, { infected: 99, dead: 90, cure: 99.9 });
    for (let k = 0; k < 120; k++) step(g, W);
    expect(g.status).toBe('playing');
  });
});
