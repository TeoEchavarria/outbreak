import { geoBounds, geoContains } from 'd3-geo';
import { FEATURES, byM } from './geo';
import { WORLD as W } from './world';

export interface GFeat { f: (typeof FEATURES)[number]; idx: number; b: [[number, number], [number, number]] }
export const GLOBE_FEATS: GFeat[] = FEATURES.map((f) => ({ f, idx: byM.get(String(f.id)) ?? -1, b: geoBounds(f) as [[number, number], [number, number]] }));

/** Pais (indice en GLOBE_FEATS) que contiene un punto lng/lat, o -1. */
export function featureAt(lng: number, lat: number): number {
  for (let i = 0; i < GLOBE_FEATS.length; i++) {
    const [[w, s], [e, n]] = GLOBE_FEATS[i].b;
    if (lat < s || lat > n) continue;
    const inLng = w <= e ? lng >= w && lng <= e : lng >= w || lng <= e;
    if (inLng && geoContains(GLOBE_FEATS[i].f, [lng, lat])) return i;
  }
  return -1;
}

/** Puntos (lng,lat) dentro de cada pais para dibujar infectados/muertos; se generan poco a poco. */
export const DOTS_LL: Float32Array[] = Array.from({ length: W.n }, () => new Float32Array(0));
let nextFeat = 0;
let seed = 4242;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
export function buildDotsStep(budget = 4) {
  let done = 0;
  while (nextFeat < GLOBE_FEATS.length && done < budget) {
    const g = GLOBE_FEATS[nextFeat++];
    if (g.idx < 0) continue;
    const [[w, s], [e, n]] = g.b;
    const width = w <= e ? e - w : e + 360 - w;
    const count = Math.max(8, Math.min(70, Math.round(Math.sqrt(width * (n - s)) * 3)));
    const pts: number[] = [];
    for (let t = 0; t < count * 14 && pts.length < count * 2; t++) {
      let lng = w + rnd() * width;
      if (lng > 180) lng -= 360;
      const lat = s + rnd() * (n - s);
      if (geoContains(g.f, [lng, lat])) pts.push(lng, lat);
    }
    DOTS_LL[g.idx] = Float32Array.from(pts);
    done++;
  }
}
