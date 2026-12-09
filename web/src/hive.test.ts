import { describe, expect, it } from 'vitest';
import { hiveLayout } from './components/Evolution';
import { familyOf } from './game/families';
import { SPECIAL_TYPES } from './game/levels';

const cases: [string, string][] = [['transmission', ''], ['symptom', ''], ['ability', ''], ...SPECIAL_TYPES.map((t) => ['special', t] as [string, string])];

describe('colmena de genes por grupos', () => {
  for (const [cat, type] of cases) {
    it(`${cat}${type ? ' / ' + type : ''}: sin solapes, racimos conectados y separados`, () => {
      const h = hiveLayout(cat as never, type);
      const ids = h.items.map((u) => u.id);
      expect(h.pos.size).toBe(ids.length);
      // sin solapes
      const keys = new Set(ids.map((id) => h.pos.get(id)!.x.toFixed(3) + ',' + h.pos.get(id)!.y.toFixed(3)));
      expect(keys.size).toBe(ids.length);
      // dentro del tablero
      for (const id of ids) { const p = h.pos.get(id)!; expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(h.Wu); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(h.Hu); }
      const dist = (a: string, b: string) => Math.hypot(h.pos.get(a)!.x - h.pos.get(b)!.x, h.pos.get(a)!.y - h.pos.get(b)!.y);
      // cada familia forma un racimo conexo por adyacencia
      const byFam = new Map<string, string[]>();
      for (const id of ids) { const f = familyOf(id); byFam.set(f, [...(byFam.get(f) ?? []), id]); }
      for (const [, mem] of byFam) {
        const seen = new Set([mem[0]]); const q = [mem[0]];
        while (q.length) { const a = q.pop()!; for (const b of mem) if (!seen.has(b) && dist(a, b) < 0.9) { seen.add(b); q.push(b); } }
        expect(seen.size).toBe(mem.length);
      }
      // racimos de familias distintas no se tocan
      for (const a of ids) for (const b of ids) if (a < b && familyOf(a) !== familyOf(b)) expect(dist(a, b)).toBeGreaterThan(0.9);
    });
  }
  it('el layout es determinista', () => {
    expect(JSON.stringify([...hiveLayout('symptom').pos])).toBe(JSON.stringify([...hiveLayout('symptom').pos]));
  });
});
