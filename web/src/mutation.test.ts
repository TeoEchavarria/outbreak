import { describe, expect, it } from 'vitest';
import { newGame, mutateSymptom, involve, canInvolve } from './game/engine';
import { involveCost, mutProbability, spreadGate, MUT_WINDOW } from './game/balance';
import { TRAIL_MAX, TRAIL_LIFE, Traffic } from './game/traffic';
import { UPGRADE_BY_ID } from './game/upgrades';
import { WORLD as W } from './game/world';

const mk = (seed = 4) => newGame(W, { name: 'T', startId: 'COL', difficulty: 'normal', autoCollect: false, seed, startDate: 0 });

describe('propagacion sigmoide', () => {
  it('umbral: casi nada con poca saturacion, techo 1 al saturar', () => {
    for (const k of ['land', 'sea', 'air'] as const) {
      expect(spreadGate(k, 0)).toBe(0);
      expect(spreadGate(k, 0.01)).toBeLessThan(0.05);
      expect(spreadGate(k, 1)).toBeCloseTo(1, 5);
    }
    expect(spreadGate('land', 0.3)).toBeGreaterThan(spreadGate('air', 0.3));
  });
});

describe('mutacion espontanea de sintomas', () => {
  it('p decrece con mas sintomas activos y crece con hipermutacion', () => {
    expect(mutProbability(0, 20, 30)).toBeLessThan(mutProbability(0, 5, 30));
    expect(mutProbability(1, 5, 30)).toBeGreaterThan(mutProbability(0, 5, 30));
    expect(mutProbability(0, 30, 30)).toBe(0);
  });
  it('muta sintomas validos, gratis, y es determinista por semilla', () => {
    const run = (seed: number) => { const g = mk(seed); const out: string[] = []; for (let i = 0; i < 4000; i++) { g.tick = 60 + (i % 40) * MUT_WINDOW; g.totals = { ...g.totals, i: g.totals.s * 0.05 }; const id = mutateSymptom(g); if (id) out.push(id); } return { g, out }; };
    const a = run(7), b = run(7);
    expect(a.out.length).toBeGreaterThan(0);
    expect(a.out).toEqual(b.out);
    for (const id of a.out) { expect(UPGRADE_BY_ID.get(id)!.cat).toBe('symptom'); expect(a.g.spent?.[id]).toBeUndefined(); }
    expect(new Set(a.g.upgrades).size).toBe(a.g.upgrades.length);
  });
  it('involucionar cuesta ADN creciente y bloquea la re-mutacion', () => {
    expect(involveCost(1)).toBeGreaterThan(involveCost(0));
    const g = mk(); g.points = 100; g.tick = 100; g.totals = { ...g.totals, i: g.totals.s * 0.05 };
    let id: string | null = null;
    for (let i = 0; i < 500 && !id; i++) { g.tick = 100 + i * MUT_WINDOW; id = mutateSymptom(g); }
    expect(id).toBeTruthy();
    expect(canInvolve(g, id!)).toBe(true);
    const before = g.points;
    expect(involve(g, id!)).toBe(true);
    expect(g.points).toBe(before - involveCost(0));
    expect(g.upgrades).not.toContain(id);
    expect(g.mutCool![id!]).toBeGreaterThan(g.tick);
  });
});

describe('estelas de aviones', () => {
  it('maximo 15, expiran y solo aereas', () => {
    const g = mk(); const tr = new Traffic();
    g.routes = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, from: 0, to: 1 + (i % 5), kind: i % 3 === 0 ? 'sea' : 'air', t: 0 })) as typeof g.routes;
    tr.update(0.01, g, 1);
    expect(tr.trails.length).toBeLessThanOrEqual(TRAIL_MAX);
    expect(tr.trails.length).toBeGreaterThan(0);
    tr.update(TRAIL_LIFE + 0.1, null, 0);
    expect(tr.trails.length).toBe(0);
  });
});

import { sanitizeTelemetry } from '../server/validate.mjs';
import { buildTelemetry } from './telemetry';
describe('telemetria de partida', () => {
  it('no incluye nombre ni texto libre y la lista blanca descarta basura', () => {
    const g = mk(); g.name = 'Persona Real';
    const t = buildTelemetry(g, 2, 'es');
    expect(JSON.stringify(t)).not.toContain('Persona Real');
    const s = sanitizeTelemetry({ ...t, genes: ['air1', '<script>', 'x'.repeat(40)], extra: 'no', flags: { ok: 1, 'bad key!': 2 } })!;
    expect(s.genes).toEqual(['air1']);
    expect(s).not.toHaveProperty('extra');
    expect(s.flags).toEqual({ ok: 1 });
    expect(sanitizeTelemetry({ v: 2 })).toBeNull();
    expect((s.curve as unknown[]).length).toBeLessThanOrEqual(60);
  });
});
