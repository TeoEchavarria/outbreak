import { describe, expect, it } from 'vitest';
import { hiveLayout } from './components/Evolution';
import { SPECIAL_TYPES } from './game/levels';

const cases: [string, string][] = [['transmission', ''], ['symptom', ''], ['ability', ''], ...SPECIAL_TYPES.map((t) => ['special', t] as [string, string])];

describe('colmena de genes por grupos', () => {
  for (const [cat, type] of cases) {
    it(`${cat}${type ? ' / ' + type : ''}: sin solapes, una masa compacta y conexa`, () => {
      const h = hiveLayout(cat as never, type);
      const ids = h.items.map((u) => u.id);
      expect(h.pos.size).toBe(ids.length);
      // sin solapes
      const keys = new Set(ids.map((id) => h.pos.get(id)!.x.toFixed(3) + ',' + h.pos.get(id)!.y.toFixed(3)));
      expect(keys.size).toBe(ids.length);
      // dentro del tablero
      for (const id of ids) { const p = h.pos.get(id)!; expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(h.Wu); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(h.Hu); }
      const dist = (a: string, b: string) => Math.hypot(h.pos.get(a)!.x - h.pos.get(b)!.x, h.pos.get(a)!.y - h.pos.get(b)!.y);
      // todo el arbol forma UNA masa conexa por adyacencia (los grupos se solapan y se pegan entre si)
      const seen = new Set([ids[0]]); const q = [ids[0]];
      while (q.length) { const a2 = q.pop()!; for (const b2 of ids) if (!seen.has(b2) && dist(a2, b2) < 0.9) { seen.add(b2); q.push(b2); } }
      expect(seen.size).toBe(ids.length);
      // y es compacta: la caja del tablero no es mucho mayor que los hexagonos que hay
      expect(h.Wu * h.Hu).toBeLessThan(ids.length * 1.6);
    });
  }
  it('el layout es determinista', () => {
    expect(JSON.stringify([...hiveLayout('symptom').pos])).toBe(JSON.stringify([...hiveLayout('symptom').pos]));
  });
});
