import { describe, expect, it } from 'vitest';
import { dnaBudget, dnaFlow, dnaT0, DNA_PASSIVE_TOTAL } from './game/balance';
import { buy, canBuy, canDevolve, devolve, excludedBy, newGame, passiveDnaRate } from './game/engine';
import { isVisibleGene } from './game/families';
import { UPGRADES } from './game/upgrades';
import { WORLD as W } from './game/world';

const mk = () => newGame(W, { name: 'T', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 4, startDate: 0 });
const visibleOf = (owned: string[], cat: string) => UPGRADES.filter((u) => u.cat === cat && !u.only && isVisibleGene(owned, u.requires, u.id)).map((u) => u.id);

describe('arbol progresivo', () => {
  it('al inicio solo se ven las raices y al comprar se habilitan sus hijos', () => {
    const g = mk();
    const roots = visibleOf(g.upgrades, 'transmission');
    expect(roots).toEqual(expect.arrayContaining(['contact', 'air1', 'water1', 'blood', 'insects']));
    expect(roots).not.toContain('air2');
    expect(roots.length).toBeLessThan(10);
    expect(visibleOf(['air1'], 'transmission')).toEqual(expect.arrayContaining(['air2', 'tourism']));
  });
  it('un gen con varios requisitos aparece con cualquiera de ellos', () => {
    expect(visibleOf([], 'symptom')).not.toContain('neuro');
    expect(visibleOf(['organfail'], 'symptom')).toContain('neuro'); // caminos alternativos: basta uno de los requisitos
    expect(visibleOf(['coma'], 'symptom')).toContain('neuro');
  });
});

describe('bifurcaciones y devolver', () => {
  it('comprar un gen de una bifurcacion bloquea a sus hermanos hasta devolverlo', () => {
    const g = mk(); g.points = 999;
    buy(g, 'water1'); buy(g, 'water2');
    expect(excludedBy(g, 'sewage')).toBe('water2');
    expect(canBuy(g, 'sewage')).toBe(false);
    expect(canBuy(g, 'cargo')).toBe(false);
    expect(devolve(g, 'water2')).toBe(true);
    expect(canBuy(g, 'sewage')).toBe(true);
  });
  it('devolver reembolsa el 75 % y respeta las dependencias', () => {
    const g = mk(); g.points = 999;
    buy(g, 'air1'); const spent = g.spent!['air1'];
    buy(g, 'air2');
    expect(canDevolve(g, 'air1')).toBe(false); // air2 depende de air1
    const spent2 = g.spent!['air2'], before = g.points;
    expect(devolve(g, 'air2')).toBe(true);
    expect(g.points - before).toBe(Math.round(spent2 * 0.75));
    expect(canDevolve(g, 'air1')).toBe(true);
    const b2 = g.points;
    expect(devolve(g, 'air1')).toBe(true);
    expect(g.points - b2).toBe(Math.round(spent * 0.75));
    expect(g.upgrades).not.toContain('air1');
  });
  it('los genes que dan las mutaciones gratis no se pueden devolver', () => {
    const g = mk(); g.upgrades.push('mutation');
    expect(canDevolve(g, 'mutation')).toBe(false);
  });
});

describe('economia de ADN sigmoide', () => {
  const t0 = dnaT0(1000);
  it('P(t) es una S: P(0)~P0, P(t0)=(P0+C)/2, monotona y con meseta en C', () => {
    expect(dnaBudget(0, 8, t0)).toBeLessThan(8 + 0.01 * (DNA_PASSIVE_TOTAL - 8));
    expect(dnaBudget(t0, 8, t0)).toBeCloseTo((8 + DNA_PASSIVE_TOTAL) / 2, 6);
    expect(dnaBudget(3000, 8, t0)).toBeCloseTo(DNA_PASSIVE_TOTAL, 0);
    let prev = -1; for (const t of [0, 100, 300, 500, 700, 1000, 1500]) { const p = dnaBudget(t, 8, t0); expect(p).toBeGreaterThan(prev); prev = p; }
  });
  it('el ingreso tiene su maximo en el punto de inflexion y casi cero en la meseta', () => {
    const peak = dnaFlow(t0, 8, t0);
    for (const t of [0, 150, 300, 700, 900, 1200]) expect(dnaFlow(t, 8, t0)).toBeLessThan(peak);
    expect(dnaFlow(1500, 8, t0)).toBeLessThan(0.05 * peak);
    expect(dnaFlow(100, 8, t0)).toBeLessThan(0.35 * peak);
  });
  it('el ADN pasivo es una campana: bajo al inicio, maximo en el medio, bajo al final; las colonias compensan', () => {
    const early = passiveDnaRate(50, 30, 0, 0), mid = passiveDnaRate(t0, 30, 0, 0), late = passiveDnaRate(1400, 30, 0, 0);
    expect(mid).toBeGreaterThan(early * 3); expect(mid).toBeGreaterThan(late * 3);
    expect(passiveDnaRate(1400, 30, 3, 0.1)).toBeGreaterThan(passiveDnaRate(1400, 30, 0, 0));
  });
});
