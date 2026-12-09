import { geoPath, geoTransform } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import atlas from 'world-atlas/countries-110m.json';
import { CLIMATE_RGB } from './traits';
import { WORLD as W } from './world';

// ---- mapa plano "comprimido" (menos mar entre continentes; no es realista a proposito) ----
export const MAP_W = 1000;
const LNG0 = -150, LNG1 = 180, LAT_TOP = 82, LAT_BOT = -56, STRETCH = 1.25;
const K = MAP_W / (LNG1 - LNG0);
export const MAP_H = Math.round((LAT_TOP - LAT_BOT) * K * STRETCH);

const topo = atlas as unknown as Topology;
const countries = topo.objects.countries as GeometryCollection;
const fc = feature(topo, countries);
export const FEATURES = fc.features.filter((f) => f.id !== '010');

type Group = 'americas' | 'greenland' | 'iceland' | 'other';
/** Desplazamiento en longitud: America se acerca a Europa/Africa; la forma de la costa se conserva. */
function dxOf(group: Group, lat: number): number {
  if (group === 'americas') {
    const up = 14 * Math.min(1, Math.max(0, lat / 25)); // mas al norte, mas desplazamiento...
    const down = 14 * Math.min(1, Math.max(0, (lat - 40) / 20)); // ...pero vuelve a 12 en el Artico para no pegarse a Groenlandia
    return 12 + up - down;
  }
  if (group === 'greenland') return 12;
  if (group === 'iceland') return 14; // Islandia se aleja de Groenlandia
  return 0;
}
export function proj(lng: number, lat: number, group: Group): [number, number] {
  // las piezas cortadas en el antimeridiano (Chukotka, Fiyi, Aleutianas) se unen a su vecina
  if (group === 'other' && lng < LNG0) lng += 360;
  else if (group === 'americas' && lng > 100) lng -= 360;
  return [(lng + dxOf(group, lat) - LNG0) * K, (LAT_TOP - lat) * K * STRETCH];
}
const groupOf = (idx: number, id: string | undefined): Group => {
  if (id === '304') return 'greenland';
  if (id === '352') return 'iceland';
  if (idx >= 0) return W.countries[idx].region === 'Americas' ? 'americas' : 'other';
  return id === '238' ? 'americas' : 'other';
};
const pathFor = (g: Group) => geoPath(geoTransform({ point(x: number, y: number) { const [X, Y] = proj(x, y, g); this.stream.point(X, Y); } }));
const PATHS: Record<Group, ReturnType<typeof pathFor>> = { americas: pathFor('americas'), greenland: pathFor('greenland'), iceland: pathFor('iceland'), other: pathFor('other') };

export const byM = new Map(W.countries.map((c, i) => [c.m, i]));

export interface Shape { key: string; idx: number; d: string; b: [[number, number], [number, number]] }
export const SHAPES: Shape[] = FEATURES.map((f, k) => {
  const idx = byM.get(String(f.id)) ?? -1;
  const p = PATHS[groupOf(idx, String(f.id))];
  return { key: String(f.id ?? 'x' + k), idx, d: p(f) ?? '', b: p.bounds(f) };
});
/** Contornos de cada pais como lineas (fronteras + costa). */
export const BORDERS_D = SHAPES.map((s) => s.d).join('');
export const COAST_D = '';

/** Paises que se dibujan ademas como marcador: islas diminutas y los que no existen en el mapa de 110 m. */
export const MARKER_IDX: number[] = (() => {
  const small = new Set(SHAPES.filter((sh) => sh.idx >= 0 && (sh.b[1][0] - sh.b[0][0]) * (sh.b[1][1] - sh.b[0][1]) < 110).map((sh) => sh.idx));
  W.countries.forEach((c, i) => { if (c.marker) small.add(i); });
  return [...small];
})();

export const CENTER: [number, number][] = W.countries.map((c, i) => proj(c.lng, c.lat, groupOf(i, c.m)));
export const CENTER_LL: [number, number][] = W.countries.map((c) => [c.lng, c.lat]);

// ---- color base de la tierra: indica el CLIMA del pais (explicado en la leyenda) ----
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
const mixc = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const BASE_COLOR: [number, number, number][] = W.countries.map((c, i) => {
  const base = CLIMATE_RGB[W.traits[i].climate];
  const j = hash(c.id);
  let col = mixc(base, [base[0] * 0.86, base[1] * 0.86, base[2] * 0.86], j); // leve variacion para distinguir fronteras
  if (W.traits[i].climate === 'cold' && Math.abs(c.lat) > 62) col = mixc(col, [228, 236, 240], Math.min(1, (Math.abs(c.lat) - 62) / 18));
  return col;
});
