import { describe, expect, it } from 'vitest';
import { newGame, step, buy } from './game/engine';
import { PATHOGENS, SPECIAL_TYPES } from './game/levels';
import { AIR_HUBS, PORT_HUBS, Traffic, arcPoint } from './game/traffic';
import { WORLD as W } from './game/world';
import { CENTER } from './game/geo';

const mk = (o: Partial<Parameters<typeof newGame>[1]> = {}) => newGame(W, { name: 'T', startId: 'COL', difficulty: 'normal', autoCollect: false, seed: 4, startDate: 0, ...o });

describe('trafico animado', () => {
  it('los arcos empiezan y terminan en los paises', () => {
    const a = W.index.get('USA')!, b = W.index.get('GBR')!;
    const p0 = arcPoint({ kind: 'air', from: a, to: b }, 0), p1 = arcPoint({ kind: 'air', from: a, to: b }, 1);
    expect(p0.x).toBeCloseTo(CENTER[a][0], 3);
    expect(p1.y).toBeCloseTo(CENTER[b][1], 3);
  });
  it('hay hubs aereos y portuarios', () => {
    expect(AIR_HUBS.length).toBeGreaterThan(40);
    expect(PORT_HUBS.every((i) => !W.countries[i].landlocked)).toBe(true);
  });
  it('cada contagio real genera un vehiculo infectado', () => {
    const g = mk(); g.points = 999; for (const id of ['contact', 'air1', 'water1', 'insects']) buy(g, id);
    const tr = new Traffic();
    let real = 0;
    for (let k = 0; k < 900 && real === 0; k++) {
      step(g, W);
      tr.update(0.05, g, 1);
      real = tr.vehicles.filter((v) => v.real && v.infected).length;
    }
    expect(real).toBeGreaterThan(0);
  });
  it('en pausa no se mueve nada', () => {
    const tr = new Traffic();
    tr.update(1, null, 1);
    const n = tr.vehicles.length;
    tr.update(1, null, 0);
    expect(tr.vehicles.length).toBe(n);
  });
});

describe('tipos especiales', () => {
  for (const t of SPECIAL_TYPES) {
    it(`${t}: conserva la poblacion y es determinista`, () => {
      const a = mk({ level: undefined, pathogen: t, seed: 9 }), b = mk({ pathogen: t, seed: 9 });
      a.points = 99; b.points = 99;
      for (const g of [a, b]) { buy(g, 'contact'); buy(g, 'air1'); buy(g, 'fever'); }
      for (let k = 0; k < 200; k++) { step(a, W); step(b, W); }
      const total = a.countries.reduce((s, c) => s + c.s + c.i + c.d, 0);
      expect(Math.abs(total - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(PATHOGENS[t].special).toBe(true);
    });
  }
  it('el gusano neural no mata hasta infectar a medio mundo', () => {
    const g = mk({ pathogen: 'neural', seed: 3 });
    g.points = 999; for (const id of ['contact', 'air1', 'fever', 'pneumonia']) buy(g, id);
    for (let k = 0; k < 60; k++) step(g, W);
    expect(g.totals.d).toBe(0);
  });
});

import { infectedVehicleProb } from './game/traffic';
describe('probabilidad de vehiculos infectados', () => {
  it('es casi cero con pocos infectados y crece con la infeccion', () => {
    expect(infectedVehicleProb(1e-6, 0, 'air')).toBeLessThan(0.001);
    expect(infectedVehicleProb(0, 0, 'sea')).toBe(0);
    let prev = 0;
    for (const f of [1e-5, 1e-4, 1e-3, 1e-2, 0.03]) { const p = infectedVehicleProb(f, 0, 'air'); expect(p).toBeGreaterThan(prev); prev = p; }
    expect(infectedVehicleProb(0.01, 0, 'air')).toBeCloseTo(1 - Math.pow(0.99, 150), 6);
    expect(infectedVehicleProb(1, 0, 'air')).toBeCloseTo(1, 6);
  });
  it('los enfermos visibles viajan menos y los barcos (mas gente) llevan infectados mas a menudo', () => {
    expect(infectedVehicleProb(0.01, 1, 'air')).toBeLessThan(infectedVehicleProb(0.01, 0, 'air'));
    expect(infectedVehicleProb(0.001, 0, 'sea')).toBeGreaterThan(infectedVehicleProb(0.001, 0, 'air'));
  });
  it('la fraccion de vehiculos ambientales infectados sigue a la infeccion', () => {
    const g = newGame(W, { name: 'T', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 3, startDate: 0 });
    const tr = new Traffic();
    tr.update(1, g, 1);
    // un pais con 1 infectado entre 340 M: practicamente ninguno rojo
    for (let k = 0; k < 60; k++) tr.update(0.5, g, 1);
    const red = tr.vehicles.filter((v) => v.infected && !v.real).length;
    expect(red).toBeLessThanOrEqual(1);
  });
});
