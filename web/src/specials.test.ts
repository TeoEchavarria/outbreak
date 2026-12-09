import { describe, expect, it } from 'vitest';
import { ABILITIES } from './game/abilities';
import { buy, canBuy, castAbility, newGame, step } from './game/engine';
import { SPECIAL_TYPES } from './game/levels';
import type { PathogenType } from './game/levels';
import { UPGRADES, UPGRADE_BY_ID } from './game/upgrades';
import { WORLD as W } from './game/world';

const mk = (pathogen: PathogenType, start = 'USA', seed = 5) => newGame(W, { name: 'T', startId: start, difficulty: 'normal', autoCollect: false, seed, startDate: 0, pathogen });
const total = (g: ReturnType<typeof mk>) => g.countries.reduce((s, c) => s + c.s + c.i + c.d, 0);

describe('arboles de los tipos especiales', () => {
  it('los ids de genes son unicos y cada especial tiene su arbol', () => {
    expect(new Set(UPGRADES.map((u) => u.id)).size).toBe(UPGRADES.length);
    for (const t of SPECIAL_TYPES) expect(UPGRADES.filter((u) => u.only === t).length).toBeGreaterThanOrEqual(12);
  });
  it('un gen especial solo se puede comprar con su tipo de patogeno', () => {
    const virus = mk('virus'); virus.points = 99;
    expect(canBuy(virus, 'trojan1')).toBe(false);
    const neural = mk('neural'); neural.points = 99;
    expect(canBuy(neural, 'trojan1')).toBe(true);
    expect(canBuy(neural, 'horde1')).toBe(false);
  });
  it('cada habilidad activa tiene un gen que existe y es de su mismo tipo', () => {
    for (const a of ABILITIES) { const up = UPGRADE_BY_ID.get(a.needs); expect(up?.only).toBe(a.type); }
    expect(new Set(ABILITIES.map((a) => a.type))).toEqual(new Set(SPECIAL_TYPES));
  });
});

describe('habilidades activas', () => {
  it('troyano: infecta un pais con aeropuertos cerrados, cuesta espera y bloquea el reuso', () => {
    const g = mk('neural'); g.points = 99; buy(g, 'trojan1');
    const jp = W.index.get('JPN')!;
    g.countries[jp].airClosed = true;
    expect(castAbility(g, W, 'trojan', jp)).toBe('');
    expect(g.countries[jp].i).toBeGreaterThan(0);
    expect(castAbility(g, W, 'trojan', W.index.get('BRA')!)).toBe('cooldown');
    expect(Math.abs(total(g) - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
  it('sin el gen, sin ADN o con objetivo invalido da error', () => {
    const g = mk('necro'); g.points = 0;
    expect(castAbility(g, W, 'horde', 0)).toBe('locked');
    g.points = 99; buy(g, 'horde1'); g.points = 0;
    expect(castAbility(g, W, 'horde', W.index.get('CAN')!)).toBe('noDna');
    g.points = 99;
    expect(castAbility(g, W, 'horde', W.index.get('JPN')!)).toBe('badTarget'); // no es vecino de un infectado
    expect(castAbility(g, W, 'horde', W.index.get('MEX')!)).toBe('');
  });
  it('reanimar: los muertos se levantan e infectan a sanos sin restar muertes', () => {
    const g = mk('necro'); g.points = 99; buy(g, 'reanim1');
    const us = g.countries[W.index.get('USA')!];
    us.d = 100000; us.s -= 100000;
    const before = us.i, s0 = us.s;
    expect(castAbility(g, W, 'reanimate', W.index.get('USA')!)).toBe('');
    expect(us.i).toBeGreaterThan(before);
    expect(us.s).toBeLessThan(s0);
    expect(us.d).toBe(100000);
    expect(Math.abs(total(g) - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
  it('colonia: se crea una vez por pais y genera ADN con el tiempo', () => {
    const g = mk('simian'); g.points = 50; buy(g, 'colonies');
    const us = W.index.get('USA')!;
    expect(castAbility(g, W, 'colony', us)).toBe('');
    expect(g.structs).toContain(us);
    g.abil = {};
    expect(castAbility(g, W, 'colony', us)).toBe('badTarget');
    g.points = 5;
    const p0 = g.points;
    for (let k = 0; k < 120; k++) step(g, W);
    expect(g.points).toBeGreaterThan(p0 + 5);
  });
  it('fragmentar mata a todos los infectados de un pais y da ADN', () => {
    const g = mk('xeno'); g.points = 99; buy(g, 'shatter');
    const us = g.countries[W.index.get('USA')!];
    us.s -= 50000; us.i += 50000;
    const p0 = g.points;
    expect(castAbility(g, W, 'shatter', W.index.get('USA')!)).toBe('');
    expect(us.i).toBe(0);
    expect(g.points).toBeGreaterThan(p0);
  });
  it('alineacion cristalina acelera el contagio local', () => {
    const run = (align: boolean) => {
      const g = mk('xeno', 'USA', 9); g.points = 99; buy(g, 'align');
      if (align) castAbility(g, W, 'align', W.index.get('USA')!);
      for (let k = 0; k < 20; k++) step(g, W);
      return g.countries[W.index.get('USA')!].i;
    };
    expect(run(true)).toBeGreaterThan(run(false) * 1.2);
  });
  it('furia de sangre mata parte del pais y devuelve ADN', () => {
    const g = mk('shadow'); g.points = 99; buy(g, 'rage');
    const us = g.countries[W.index.get('USA')!];
    us.s -= 1e6; us.i += 1e6;
    const d0 = us.d;
    expect(castAbility(g, W, 'rage', W.index.get('USA')!)).toBe('');
    expect(us.d).toBeGreaterThan(d0);
    expect(Math.abs(total(g) - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
});
