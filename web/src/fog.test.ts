import { describe, expect, it } from 'vitest';
import { buy, canBuy, canDevolve, devolve, DNA_T, dnaDecay, excludedBy, newGame, passiveDnaRate } from './game/engine';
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

describe('economia de ADN logaritmica', () => {
  it('el decaimiento es monotono y vale 1, 1/2 y 1/3 en 0, T y 2T', () => {
    expect(dnaDecay(0)).toBe(1);
    expect(dnaDecay(DNA_T)).toBeCloseTo(0.5, 9);
    expect(dnaDecay(2 * DNA_T)).toBeCloseTo(1 / 3, 9);
    let prev = 2;
    for (const t of [0, 50, 100, 250, 500, 900, 1500]) { const d = dnaDecay(t); expect(d).toBeLessThan(prev); prev = d; }
  });
  it('el ADN pasivo cae con el tiempo aunque haya los mismos paises infectados', () => {
    const early = passiveDnaRate(10, 30, 0, 0), mid = passiveDnaRate(300, 30, 0, 0), late = passiveDnaRate(800, 30, 0, 0);
    expect(early).toBeGreaterThan(mid); expect(mid).toBeGreaterThan(late);
    expect(passiveDnaRate(600, 30, 3, 0.1)).toBeGreaterThan(passiveDnaRate(600, 30, 0, 0)); // las colonias compensan
  });
});
