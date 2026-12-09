import { describe, expect, it } from 'vitest';
import { hiveLayout } from './components/Evolution';
import { SPECIAL_TYPES } from './game/levels';
import { familyOf } from './game/families';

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
      // cada familia es un racimo conexo y las familias NO relacionadas nunca se tocan (hueco entre ellas)
      const fams = new Map<string, string[]>();
      for (const id of ids) fams.set(familyOf(id), [...(fams.get(familyOf(id)) ?? []), id]);
      for (const [, list] of fams) {
        const seen = new Set([list[0]]); const q = [list[0]];
        while (q.length) { const a2 = q.pop()!; for (const b2 of list) if (!seen.has(b2) && dist(a2, b2) < 0.9) { seen.add(b2); q.push(b2); } }
        expect(seen.size).toBe(list.length);
      }
      const rel = new Set<string>();
      for (const u of h.items) for (const r of u.requires) if (ids.includes(r)) { rel.add(familyOf(u.id) + '|' + familyOf(r)); rel.add(familyOf(r) + '|' + familyOf(u.id)); }
      for (const a2 of ids) for (const b2 of ids) {
        const fa = familyOf(a2), fb = familyOf(b2);
        if (fa !== fb && !rel.has(fa + '|' + fb)) expect(dist(a2, b2)).toBeGreaterThan(0.9);
      }
      expect(h.Wu * h.Hu).toBeLessThan(ids.length * 3.2);
    });
  }
  it('el layout es determinista', () => {
    expect(JSON.stringify([...hiveLayout('symptom').pos])).toBe(JSON.stringify([...hiveLayout('symptom').pos]));
  });
});
