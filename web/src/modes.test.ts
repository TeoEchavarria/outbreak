import { describe, expect, it } from 'vitest';
import { affordableKits, INHERIT, INHERIT_TRAITS, K_HERENCIA, TRAITS, MODE_WEIGHTS, p0Of } from './game/modes';
import { buy, canBuy, newGame } from './game/engine';
import { SPECIAL_TYPES } from './game/levels';
import { SPECIAL_UPGRADES } from './game/special_upgrades';
import { computeStats } from './game/upgrades';
import { WORLD as W } from './game/world';
import { hiveLayout } from './components/Evolution';

const roots = (m: string) => SPECIAL_UPGRADES.filter((u) => u.only === m && u.requires.length === 0).map((u) => ({ id: u.id, cost: u.cost }));

describe('modos especiales', () => {
  for (const m of SPECIAL_TYPES) {
    it(`${m}: P0 permite algun kit pero no todo el kit raiz`, () => {
      const r = roots(m), p0 = p0Of(m), total = r.reduce((s, x) => s + x.cost, 0);
      const kits = affordableKits(r, p0);
      expect(kits.length).toBeGreaterThan(0);
      expect(kits.every((k) => k.length < r.length)).toBe(true);
      for (const k of kits) expect(k.reduce((s, id) => s + r.find((x) => x.id === id)!.cost, 0)).toBeLessThanOrEqual(p0);
      expect(total).toBeGreaterThan(p0);
    });
    it(`${m}: |B_comp| <= k_herencia y solo esos genes generales de habilidades son comprables`, () => {
      expect(INHERIT_TRAITS[m].length).toBeLessThanOrEqual(K_HERENCIA);
      for (const tr of INHERIT_TRAITS[m]) expect(TRAITS[tr]).toBeDefined();
      const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 1, startDate: 0, pathogen: m });
      g.points = 999;
      expect(canBuy(g, INHERIT[m][0])).toBe(true);
      const blocked = Object.values(TRAITS).flat().filter((id) => !INHERIT[m].includes(id));
      for (const id of blocked) expect(canBuy(g, id)).toBe(false);
      const ids = hiveLayout('ability', m).items.map((u) => u.id);
      for (const id of blocked) expect(ids).not.toContain(id);
    });
    it(`${m}: los pesos cambian T_eff y M_eff respecto al modo base`, () => {
      const set = ['cough', 'sneeze', 'fever', 'hemorrhage', 'organfail', 'air1', 'water1', 'rodents'];
      const base = computeStats(set), mod = computeStats(set, {}, m);
      expect(MODE_WEIGHTS[m]).toBeDefined();
      expect(mod.infectivity !== base.infectivity || mod.lethality !== base.lethality || mod.airborne !== base.airborne || mod.air !== base.air || mod.water !== base.water || mod.land !== base.land).toBe(true);
    });
  }
  it('los tipos estandar no cambian (omega = psi = 1)', () => {
    const set = ['cough', 'fever', 'air1', 'water1'];
    expect(computeStats(set, {}, 'virus')).toEqual(computeStats(set));
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 1, startDate: 0, pathogen: 'virus' });
    g.points = 50; expect(buy(g, 'heat1')).toBe(true);
  });
  it('el ADN inicial coincide con P0', () => {
    for (const m of SPECIAL_TYPES) expect(newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 1, startDate: 0, pathogen: m }).points).toBeGreaterThanOrEqual(p0Of(m));
  });
});
