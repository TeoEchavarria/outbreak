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
