import { describe, expect, it } from 'vitest';
import { C_MAX, I_BASE, incomeCapped, intensity, stepCost } from './game/balance';

describe('economia con techo y ritmo', () => {
  it('el ingreso nunca supera Rmax y se anula en el techo', () => {
    expect(incomeCapped(100, 0)).toBeLessThanOrEqual(0.7);
    expect(incomeCapped(100, C_MAX)).toBe(0);
  });
  it('la intensidad alcanza su pico en el medio juego', () => {
    expect(intensity(0.5)).toBeGreaterThan(intensity(0.1) * 2.5);
    expect(intensity(0.5)).toBeGreaterThan(intensity(0.95) * 2.5);
    expect(intensity(0)).toBeGreaterThanOrEqual(I_BASE);
  });
  it('el coste crece de forma no lineal por familia', () => {
    const a = stepCost(10, 0, 0), b = stepCost(10, 1, 0), c = stepCost(10, 3, 0);
    expect(b).toBeGreaterThan(a);
    expect(c - b).toBeGreaterThan(b - a);
  });
});

import { terminalPressure } from './game/balance';
import { isLevelUnlocked } from './store';
describe('presion terminal L_min', () => {
  it('solo actua en fase tardia y con deficit de letalidad', () => {
    expect(terminalPressure(0.3, 0.9, 0, 0.02)).toBe(1);
    expect(terminalPressure(0.8, 0.2, 0, 0.02)).toBe(1);
    expect(terminalPressure(0.8, 0.9, 0.02, 0.02)).toBe(1);
    expect(terminalPressure(0.8, 0.9, 0, 0.02)).toBeCloseTo(1.6, 5);
    expect(terminalPressure(0.8, 0.9, 0.01, 0.02)).toBeCloseTo(1.3, 5);
  });
});
describe('campana progresiva', () => {
  it('el capitulo N+1 exige ganar el N', () => {
    expect(isLevelUnlocked({ stars: {} }, 1)).toBe(true);
    expect(isLevelUnlocked({ stars: {} }, 2)).toBe(false);
    expect(isLevelUnlocked({ stars: { 1: 1 } }, 2)).toBe(true);
    expect(isLevelUnlocked({ stars: { 1: 1 } }, 3)).toBe(false);
    expect(isLevelUnlocked({ stars: { 1: 0, 2: 3 } }, 2)).toBe(false);
  });
});

import { computeStats, SYMPTOM_COMBOS } from './game/upgrades';
describe('combos de sintomas', () => {
  it('el par aporta transmision extra solo en su canal', () => {
    const solo = computeStats(['cough']), par = computeStats(['cough', 'sneeze']), ref = computeStats(['sneeze']);
    expect(par.airborne).toBeGreaterThan(solo.airborne + ref.airborne - 1e-9);
    expect(par.water).toBe(solo.water);
    expect(SYMPTOM_COMBOS.length).toBeGreaterThan(2);
  });
});
