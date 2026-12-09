import { describe, expect, it } from 'vitest';
import { WORLD as W } from './game/world';
import { MARKER_IDX } from './game/geo';

describe('todos los paises se pueden contagiar', () => {
  it('el grafo de aire + mar + tierra es conexo (cualquier pais llega a cualquier otro)', () => {
    const seen = new Set<number>([0]);
    const q = [0];
    while (q.length) {
      const a = q.pop()!;
      const next = [...W.airOut[a].to, ...W.seaOut[a].to, ...W.landNb[a]];
      for (const b of next) if (!seen.has(b)) { seen.add(b); q.push(b); }
    }
    expect(seen.size).toBe(W.n);
  });
  it('las islas diminutas tienen rutas aereas y maritimas', () => {
    for (const i of MARKER_IDX) {
      expect(W.airOut[i].to.length).toBeGreaterThan(0);
      if (!W.countries[i].landlocked) expect(W.seaOut[i].to.length).toBeGreaterThan(0);
    }
  });
  it('hay mas de 190 paises e incluye islas pequenas como Singapur y Maldivas', () => {
    expect(W.n).toBeGreaterThan(190);
    expect(W.index.has('SGP') && W.index.has('MDV') && W.index.has('MLT')).toBe(true);
  });
});
