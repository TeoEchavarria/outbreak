import { describe, expect, it } from 'vitest';
import { FIRST_INFINITE_ID, activeThreats, difficultyZ, estimatedWinningBuilds, generateProgressiveLevel } from './game/progressive';
import { levelById } from './game/levels';

describe('campana infinita', () => {
  it('la dificultad Z_k crece sin tope y el espacio de builds ganadoras se contrae', () => {
    for (let k = 2; k < 40; k++) { expect(difficultyZ(k)).toBeGreaterThan(difficultyZ(k - 1)); expect(estimatedWinningBuilds(k)).toBeLessThanOrEqual(estimatedWinningBuilds(k - 1)); }
    expect(estimatedWinningBuilds(1)).toBe(64);
  });
  it('la ventana de amenazas rota y crece a 4', () => {
    expect(activeThreats(1).length).toBe(3);
    expect(activeThreats(4).length).toBe(4);
    expect(activeThreats(1)[0]).not.toBe(activeThreats(2)[0]);
  });
  it('los niveles generados aprietan cura, vigilancia y ADN', () => {
    const a = generateProgressiveLevel(FIRST_INFINITE_ID), b = generateProgressiveLevel(FIRST_INFINITE_ID + 10);
    expect(b.mods!.cure!).toBeGreaterThan(a.mods!.cure!);
    expect(b.mods!.detect!).toBeGreaterThan(a.mods!.detect!);
    expect(b.mods!.dna!).toBeLessThan(a.mods!.dna!);
    expect(levelById(FIRST_INFINITE_ID + 5)).toBeDefined();
    expect(levelById(5)!.id).toBe(5);
    expect(levelById(3)).toBeDefined();
  });
});

import { sortRows } from './ranking';
describe('ranking', () => {
  it('ordena con desempate determinista por metrica', () => {
    const rows = [{ id: 'b', name: 'B', stars: 5, score: 100, worlds: 2 }, { id: 'a', name: 'A', stars: 5, score: 100, worlds: 2 }, { id: 'c', name: 'C', stars: 9, score: 10, worlds: 1 }];
    expect(sortRows(rows, 'stars').map((r) => r.id)).toEqual(['c', 'a', 'b']);
    expect(sortRows(rows, 'score')[2].id).toBe('c');
    expect(sortRows(rows, 'worlds')[0].rank).toBe(1);
  });
});
