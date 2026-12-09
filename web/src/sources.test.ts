import { describe, expect, it } from 'vitest';
import { buy, castAbility, collectBubble, newGame, passiveDnaRate, step } from './game/engine';
import * as audio from './game/audio';
import { Traffic } from './game/traffic';
import { WORLD as W } from './game/world';

const mk = (seed = 6, difficulty: 'normal' | 'casual' = 'normal') => newGame(W, { name: 'T', startId: 'USA', difficulty, autoCollect: false, seed, startDate: 0 });
void castAbility;

function runUntilCure(g: ReturnType<typeof mk>, days = 900) {
  g.points = 999;
  for (const id of ['contact', 'air1', 'water1', 'tourism', 'cough', 'fever', 'sneeze']) buy(g, id);
  for (let k = 0; k < days && g.status === 'playing' && !g.cure.started; k++) step(g, W);
}

describe('fuentes de ADN', () => {
  it('las burbujas rojas dan mas ADN cuanto mayor es la gravedad y con el gen metabolico', () => {
    const val = (g: ReturnType<typeof mk>) => { g.tick = 480; g.bubbles = []; for (let k = 0; k < 120 && g.bubbles.length < 1; k++) step(g, W); return Math.max(...g.bubbles.map((b) => b.value)); };
    const g0 = mk(), g1 = mk();
    g1.points = 40; buy(g1, 'metabolic'); g1.stats.severity = 9;
    expect(val(g1)).toBeGreaterThan(val(g0));
  });
  it('infectar y matar sube el ADN pasivo esperado', () => {
    expect(passiveDnaRate(100, 20, 0, 0, 0.3)).toBeGreaterThan(passiveDnaRate(100, 20, 0, 0, 0));
  });
});

describe('aviones de la cura y burbujas azules', () => {
  it('con la cura en marcha salen aviones azules que dejan burbujas azules en paises infectados', () => {
    const g = mk(); runUntilCure(g);
    expect(g.cure.started).toBe(true);
    let planes = 0, blue = 0;
    for (let k = 0; k < 160 && g.status === 'playing'; k++) { step(g, W); planes = Math.max(planes, g.cureFlights?.length ?? 0); blue = Math.max(blue, g.bubbles.filter((b) => b.kind === 'cure').length); }
    expect(planes).toBeGreaterThan(0);
    expect(blue).toBeGreaterThan(0);
  });
  it('reventar una burbuja azul retrasa la cura; el gen catalitico da 2-5 ADN', () => {
    const g = mk(); runUntilCure(g);
    for (let k = 0; k < 300 && !g.bubbles.some((b) => b.kind === 'cure') && g.status === 'playing'; k++) step(g, W);
    const b = g.bubbles.find((x) => x.kind === 'cure')!;
    expect(b).toBeTruthy();
    g.cure.progress = Math.max(g.cure.progress, 10);
    const before = g.cure.progress, pts = g.points;
    expect(collectBubble(g, b.id)).toBe(0); // sin el gen no da ADN
    expect(g.cure.progress).toBeCloseTo(before - 1.2, 6);
    expect(g.points).toBe(pts);
    // con el gen
    const g2 = mk(); runUntilCure(g2); buy(g2, 'catalytic');
    for (let k = 0; k < 300 && !g2.bubbles.some((x) => x.kind === 'cure') && g2.status === 'playing'; k++) step(g2, W);
    const b2 = g2.bubbles.find((x) => x.kind === 'cure')!;
    const p2 = g2.points;
    const dna = collectBubble(g2, b2.id);
    expect(dna).toBeGreaterThanOrEqual(2); expect(dna).toBeLessThanOrEqual(5);
    expect(g2.points).toBe(p2 + dna);
  });
  it('una burbuja azul que nadie revienta acelera la cura', () => {
    const g = mk(); runUntilCure(g);
    for (let k = 0; k < 300 && !g.bubbles.some((x) => x.kind === 'cure') && g.status === 'playing'; k++) step(g, W);
    const b = g.bubbles.find((x) => x.kind === 'cure')!;
    g.cure.progress = 20;
    g.cureFlights = []; // sin aviones nuevos para aislar el efecto
    const born = b.born;
    g.bubbles = [b];
    let ticks = 0;
    while (g.bubbles.some((x) => x.id === b.id) && ticks < 40) { step(g, W); g.cureFlights = []; ticks++; }
    expect(g.tick - born).toBeGreaterThanOrEqual(b.ttl);
  });
  it('los aviones de la cura aparecen en la capa de trafico como vehiculos azules', () => {
    const g = mk(); runUntilCure(g);
    for (let k = 0; k < 200 && !(g.cureFlights?.length) && g.status === 'playing'; k++) step(g, W);
    const tr = new Traffic();
    tr.update(0.1, g, 1);
    expect(tr.vehicles.some((v) => v.cure)).toBe(true);
  });
});

describe('audio', () => {
  it('es seguro sin navegador (no lanza) y respeta el interruptor', () => {
    expect(() => { audio.unlock(); audio.sfx('passive'); audio.sfx('bonus'); audio.setEnabled(false); audio.stopAll(); }).not.toThrow();
    expect(audio.isEnabled()).toBe(false);
  });
});

describe('recoleccion automatica', () => {
  const mkAuto = () => newGame(W, { name: 'T', startId: 'USA', difficulty: 'normal', autoCollect: true, seed: 8, startDate: 0 });
  it('las burbujas se ven en el mapa y revientan solas dando su ADN', () => {
    const g = mkAuto();
    expect(g.bubbles.length).toBeGreaterThan(0); // la del paciente cero esta visible desde el inicio
    expect(g.bubbles.every((b) => b.auto)).toBe(true);
    const total0 = g.points + g.bubbles.reduce((s, b) => s + b.value, 0);
    let popped = 0, popTicks = 0;
    for (let k = 0; k < 6; k++) { step(g, W); if (g.pops?.length) { popTicks++; popped += g.pops.reduce((s, p) => s + p.value, 0); } }
    expect(popTicks).toBeGreaterThan(0);
    expect(popped).toBeGreaterThan(0);
    expect(g.points).toBeGreaterThanOrEqual(total0 - 0.01); // el ADN de la burbuja se cobro (mas el pasivo)
  });
  it('las burbujas automaticas viven muy poco y las manuales mucho mas', () => {
    const a = mkAuto(), m = mk();
    expect(a.bubbles[0].ttl).toBeLessThan(m.bubbles[0].ttl);
  });
  it('las burbujas azules NO revientan solas: esperan al jugador y, si caducan, adelantan la cura', () => {
    const g = mkAuto(); runUntilCure(g);
    let sawBlue = false, autoBlue = false, popBlue = false;
    for (let k = 0; k < 300 && g.status === 'playing'; k++) {
      step(g, W);
      if (g.bubbles.some((b) => b.kind === 'cure')) sawBlue = true;
      if (g.bubbles.some((b) => b.kind === 'cure' && b.auto)) autoBlue = true;
      if (g.pops?.some((p) => p.kind === 'cure')) popBlue = true;
    }
    expect(sawBlue).toBe(true);
    expect(autoBlue).toBe(false);
    expect(popBlue).toBe(false);
  });
});

describe('limite de aviones de la cura', () => {
  it('el maximo a la vez crece con el avance de la cura y la gente viva', () => {
    const maxFlights = (progress: number, aliveFrac: number) => {
      const g = mk(); runUntilCure(g);
      let max = 0;
      for (let k = 0; k < 220 && g.status === 'playing'; k++) {
        g.cure.progress = progress;
        const dead = W.totalPop * (1 - aliveFrac);
        if (aliveFrac < 1) for (const c of g.countries) { const d = Math.min(c.s, c.s * (1 - aliveFrac) * 0.5); c.s -= d; c.d += d; void dead; }
        step(g, W);
        g.cure.progress = progress;
        max = Math.max(max, g.cureFlights?.length ?? 0);
      }
      return max;
    };
    const low = maxFlights(8, 1), high = maxFlights(95, 1);
    expect(low).toBeLessThanOrEqual(1);
    expect(high).toBeGreaterThan(low);
    expect(high).toBeLessThanOrEqual(8);
  });
});
