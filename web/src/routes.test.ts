import { describe, expect, it } from 'vitest';
import { buy, newGame, step } from './game/engine';
import { WORLD as W } from './game/world';

const share = (from: string, pred: (c: (typeof W.countries)[number]) => boolean) => {
  const r = W.airOut[W.index.get(from)!];
  let s = 0;
  for (let k = 0; k < r.to.length; k++) if (pred(W.countries[r.to[k]])) s += r.sh[k];
  return s;
};

describe('red de rutas', () => {
  it('cada pais tiene rutas aereas y no conecta con todos', () => {
    for (let a = 0; a < W.n; a++) expect(W.airOut[a].to.length).toBeGreaterThan(0);
    expect(W.airOut[W.index.get('NGA')!].to.length).toBeLessThan(40);
    expect(W.airOut[W.index.get('USA')!].to.length).toBeLessThan(110);
  });
  it('las rutas son de ida y vuelta', () => {
    for (let a = 0; a < W.n; a += 7) for (const b of W.airOut[a].to) expect(Array.from(W.airOut[b].to)).toContain(a);
  });
  it('Africa conecta sobre todo con Africa, Europa y Oriente Medio, casi nada con America', () => {
    expect(share('NGA', (c) => c.region === 'Americas')).toBeLessThan(0.2);
    expect(share('NGA', (c) => ['Africa', 'Europe'].includes(c.region) || c.sub === 'Western Asia')).toBeGreaterThan(0.7);
  });
  it('las probabilidades de cada pais suman 1', () => {
    for (const a of [0, 20, 80, 150]) expect(Array.from(W.airOut[a].sh).reduce((s, x) => s + x, 0)).toBeCloseTo(1, 4);
  });
});

describe('cierres temporales', () => {
  const mk = () => newGame(W, { name: 'T', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 11, startDate: 0 });
  it('un cierre vencido se reabre cuando la crisis es leve y no vuelve a cerrar de inmediato', () => {
    const g = mk();
    const us = W.index.get('USA')!;
    const c = g.countries[us];
    c.detected = true; c.measures = 0.9; c.airClosed = true; c.airUntil = 0;
    step(g, W);
    expect(c.airClosed).toBe(false);
    expect(c.airCool).toBeGreaterThan(g.tick);
    for (let k = 0; k < 10; k++) step(g, W);
    expect(c.airClosed).toBe(false); // en enfriamiento
  });
  it('mientras dura el cierre no se reabre', () => {
    const g = mk();
    const c = g.countries[W.index.get('USA')!];
    c.detected = true; c.measures = 0.9; c.airClosed = true; c.airUntil = 999;
    for (let k = 0; k < 5; k++) step(g, W);
    expect(c.airClosed).toBe(true);
  });
  it('durante una crisis hay cierres', () => {
    const g = mk(); g.points = 999;
    for (const id of ['contact', 'air1', 'cough', 'fever', 'sneeze', 'surfaces']) buy(g, id);
    let closes = 0;
    for (let k = 0; k < 400 && g.status === 'playing'; k++) { step(g, W); closes = g.countries.filter((c) => c.airClosed).length || closes; }
    expect(closes).toBeGreaterThan(0);
  });
});
