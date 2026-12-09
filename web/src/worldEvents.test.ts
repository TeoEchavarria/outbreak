import { describe, expect, it } from 'vitest';
import { CARD_DECK, WORLD_EVENTS, regionMods, validateCard } from './game/worldEvents';
import { chooseCard, newGame, step } from './game/engine';
import { WORLD as W } from './game/world';

describe('eventos y tarjetas del mundo', () => {
  it('ninguna tarjeta es ventaja pura y hay 3 por evento', () => {
    for (const ev of CARD_DECK) { expect(ev.cards.length).toBe(3); for (const c of ev.cards) expect(validateCard(c)).toBe(true); }
  });
  it('elegir una tarjeta aplica un efecto temporal y limpia la decision pendiente', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 5, startDate: 0 });
    g.card = { deck: 0 };
    expect(chooseCard(g, 0)).toBe(true);
    expect(g.card).toBeUndefined();
    const m = regionMods(g.evs, g.tick);
    expect(m.global.cure).toBeGreaterThan(1);
    expect(regionMods(g.evs, g.tick + 100).global.cure).toBe(1);
  });
  it('los eventos aparecen durante la partida y respetan el espacio entre ellos', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 9, startDate: 0 });
    for (let k = 0; k < 400 && g.status === 'playing'; k++) step(g, W);
    const n = g.news.filter((x) => x.k === 'wev');
    expect(n.length).toBeGreaterThan(0);
    for (let i = 1; i < n.length; i++) expect(n[i].t - n[i - 1].t).toBeGreaterThanOrEqual(14);
    expect(WORLD_EVENTS.length).toBeGreaterThan(5);
  });
  it('el juego pide decision en los hitos y no apila tarjetas', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 3, startDate: 0 });
    let seen = 0;
    for (let k = 0; k < 900 && g.status === 'playing'; k++) { step(g, W); if (g.card) { seen++; chooseCard(g, 1); } }
    expect(seen).toBeGreaterThanOrEqual(1);
    expect(seen).toBeLessThanOrEqual(3);
  });
});

import { castPulse } from './game/engine';
describe('pulsos de trade-off', () => {
  it('el pulso decae un 10 % por dia, cuesta ADN y tiene enfriamiento', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 2, startDate: 0 });
    g.points = 30;
    expect(castPulse(g, 'surge')).toBe('');
    expect(g.points).toBe(22);
    expect(castPulse(g, 'latent')).toBe('cooldown');
    step(g, W);
    expect(g.pulse!.u).toBeCloseTo(0.9, 5);
    for (let k = 0; k < 40; k++) step(g, W);
    expect(g.pulse).toBeUndefined();
  });
});

import { castIntel, hasIntel, INTEL_DAYS } from './game/engine';
describe('reconocimiento (informacion)', () => {
  it('cuesta ADN, dura 30 dias y tiene enfriamiento', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 4, startDate: 0 });
    expect(hasIntel(g)).toBe(false);
    g.points = 20;
    expect(castIntel(g)).toBe('');
    expect(g.points).toBe(15);
    expect(hasIntel(g)).toBe(true);
    expect(castIntel(g)).toBe('cooldown');
    for (let k = 0; k < INTEL_DAYS + 1; k++) step(g, W);
    expect(hasIntel(g)).toBe(false);
  });
});

describe('burbujas azules de cura', () => {
  it('con recoleccion automatica no se revientan solas ni dan ADN', () => {
    const g = newGame(W, { name: 'x', startId: 'USA', difficulty: 'normal', autoCollect: true, seed: 8, startDate: 0 });
    g.cureFlights = [{ id: 1, from: 0, to: W.index.get('USA')!, t: 0, arrive: g.tick + 1 }];
    g.countries[W.index.get('USA')!].i = 100;
    step(g, W); step(g, W);
    const b = g.bubbles.find((x) => x.kind === 'cure');
    expect(b).toBeDefined();
    expect(b!.auto).toBeUndefined();
    expect(b!.ttl).toBe(12);
  });
});
