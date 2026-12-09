import { geoPath, geoTransform } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import atlas from 'world-atlas/countries-110m.json';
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

type Group = 'americas' | 'greenland' | 'other';
/** Desplazamiento en longitud: America se acerca a Europa/Africa; la forma de la costa se conserva. */
function dxOf(group: Group, lat: number): number {
  if (group === 'americas') return 12 + 14 * Math.min(1, Math.max(0, lat / 25));
  if (group === 'greenland') return 14;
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
  if (idx >= 0) return W.countries[idx].region === 'Americas' ? 'americas' : 'other';
  return id === '238' ? 'americas' : 'other';
};
const pathFor = (g: Group) => geoPath(geoTransform({ point(x: number, y: number) { const [X, Y] = proj(x, y, g); this.stream.point(X, Y); } }));
const PATHS: Record<Group, ReturnType<typeof pathFor>> = { americas: pathFor('americas'), greenland: pathFor('greenland'), other: pathFor('other') };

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

export const CENTER: [number, number][] = W.countries.map((c, i) => proj(c.lng, c.lat, groupOf(i, c.id === 'GRL' ? '304' : undefined)));
export const CENTER_LL: [number, number][] = W.countries.map((c) => [c.lng, c.lat]);

// ---- color base de la tierra, estilo mapa satelital ----
const DESERT = new Set(['DZA', 'LBY', 'EGY', 'SAU', 'MRT', 'MLI', 'NER', 'TCD', 'SDN', 'NAM', 'BWA', 'IRN', 'AFG', 'PAK', 'IRQ', 'YEM', 'OMN', 'ARE', 'QAT', 'KWT', 'JOR', 'SYR', 'TKM', 'UZB', 'SOM', 'ESH', 'DJI', 'ERI', 'MNG', 'ISR', 'TUN', 'MAR']);
const SEMI = new Set(['AUS', 'KAZ', 'ZAF', 'ARG', 'TCD', 'ETH', 'KEN', 'ZWE', 'AGO', 'ZMB', 'CHL', 'BOL', 'MEX', 'TUR']);
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const BASE_COLOR: [number, number, number][] = W.countries.map((c) => {
  const j = hash(c.id);
  const grass: [number, number, number] = [96, 138, 62];
  const forest: [number, number, number] = [56, 104, 52];
  const sand: [number, number, number] = [205, 183, 128];
  const tundra: [number, number, number] = [150, 164, 132];
  const snow: [number, number, number] = [226, 234, 238];
  let col: [number, number, number];
  const lat = Math.abs(c.lat);
  if (c.id === 'GRL' || c.id === 'ISL' && false) col = snow;
  else if (DESERT.has(c.id)) col = mix(sand, grass, j * 0.25);
  else if (SEMI.has(c.id)) col = mix(sand, grass, 0.45 + j * 0.3);
  else if (lat > 60) col = mix(tundra, forest, 0.25 + j * 0.3);
  else if (lat < 16) col = mix(forest, grass, j * 0.5);
  else col = mix(grass, forest, j * 0.7);
  return col;
});
