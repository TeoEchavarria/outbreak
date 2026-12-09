/** PRNG mulberry32 con estado serializable (dentro del propio juego). */
export function next(g: { seed: number }): number {
  g.seed = (g.seed + 0x6d2b79f5) | 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const chance = (g: { seed: number }, p: number) => next(g) < p;
export const pick = <T,>(g: { seed: number }, arr: T[]): T => arr[Math.floor(next(g) * arr.length)];
