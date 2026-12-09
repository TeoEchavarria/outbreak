import data from '../data/countries.json';
import type { CountryData } from './types';
import { affinities, traitsOf, type Traits } from './traits';

export interface Route { to: Int32Array; sh: Float32Array }

export interface World {
  countries: CountryData[];
  index: Map<string, number>;
  n: number;
  totalPop: number;
  capShare: Float64Array; // peso de capacidad de investigacion (PIB total) normalizado
  landNb: number[][];
  airOut: Route[]; // rutas aereas de cada pais (socios y su probabilidad relativa)
  seaOut: Route[];
  paxDay: Float64Array; // pasajeros aereos por dia
  seaDay: Float64Array;
  climate: Float64Array; // estres climatico 0..1 (calor o frio)
  hot: Uint8Array; // 1 si el estres es por calor
  densF: Float64Array; // factor de densidad/urbanizacion del contagio
  hcLeth: Float64Array; // modificador de letalidad por sistema de salud
  kind: Uint8Array; // 0 sin estres, 1 calor, 2 frio, 3 arido
  aff: Float64Array; // n*6: agua, vector, animal, multitud, medico, aire
  detMul: Float64Array; // multiplicador del umbral de deteccion segun sociabilidad
  traits: Traits[];
}

function haversine(a: CountryData, b: CountryData): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}

export function buildWorld(countries: CountryData[]): World {
  const n = countries.length;
  const index = new Map(countries.map((c, i) => [c.id, i]));
  const totalPop = countries.reduce((a, c) => a + c.pop, 0);
  const cap = countries.map((c) => c.gdp * c.pop);
  const capSum = cap.reduce((a, b) => a + b, 0);
  const capShare = Float64Array.from(cap, (v) => v / capSum);
  const landNb = countries.map((c) => c.borders.map((b) => index.get(b)).filter((x): x is number => x !== undefined));
  // --- red de rutas: cada pais solo conecta con unos cuantos socios (gravedad + distancia + region) ---
  const dist: Float32Array[] = countries.map((ca) => Float32Array.from(countries, (cb) => haversine(ca, cb)));
  const airW = (a: number, b: number) => {
    const A = countries[a], B = countries[b];
    const regionBonus = A.sub === B.sub ? 2.4 : A.region === B.region ? 1.5 : 1;
    return Math.sqrt(Math.max(A.air, 5e4) * Math.max(B.air, 5e4)) * Math.exp(-dist[a][b] / 6500) * regionBonus;
  };
  const seaW = (a: number, b: number) => {
    const A = countries[a], B = countries[b];
    if (A.landlocked || B.landlocked) return 0;
    const regionBonus = A.sub === B.sub ? 2 : A.region === B.region ? 1.3 : 1;
    return Math.pow(A.pop * B.pop, 0.25) * Math.exp(-dist[a][b] / 2400) * regionBonus;
  };
  const buildRoutes = (weight: (a: number, b: number) => number, kOf: (a: number) => number): Route[] => {
    const adj: Map<number, number>[] = Array.from({ length: n }, () => new Map());
    for (let a = 0; a < n; a++) {
      const cand: [number, number][] = [];
      for (let b = 0; b < n; b++) if (b !== a) { const wt = weight(a, b); if (wt > 0) cand.push([b, wt]); }
      cand.sort((x, y) => y[1] - x[1]);
      for (const [b, wt] of cand.slice(0, kOf(a))) { adj[a].set(b, wt); adj[b].set(a, wt); } // rutas de ida y vuelta
    }
    return adj.map((m) => {
      const ents = [...m.entries()];
      const sum = ents.reduce((s2, e) => s2 + e[1], 0) || 1;
      return { to: Int32Array.from(ents, (e) => e[0]), sh: Float32Array.from(ents, (e) => e[1] / sum) };
    });
  };
  const airOut = buildRoutes(airW, (a) => Math.max(3, Math.min(26, Math.round(3 + 4 * Math.log10(Math.max(1, countries[a].air / 2e5))))));
  const seaOut = buildRoutes(seaW, (a) => (countries[a].landlocked ? 0 : Math.max(2, Math.min(9, Math.round(2 + 2 * Math.log10(Math.max(1, countries[a].air / 1e6)))))));
  const paxDay = Float64Array.from(countries, (c) => c.air / 365);
  const seaDay = Float64Array.from(countries, (c) => (c.landlocked ? 0 : (c.air / 365) * 0.5));
  const climate = new Float64Array(n);
  const hot = new Uint8Array(n);
  const densF = new Float64Array(n);
  const hcLeth = new Float64Array(n);
  const kind = new Uint8Array(n);
  const aff = new Float64Array(n * 6);
  const detMul = new Float64Array(n);
  const traits = countries.map(traitsOf);
  countries.forEach((c, i) => {
    const hotS = Math.max(0, (c.temp - 62) / 38);
    const coldS = Math.max(0, (38 - c.temp) / 38);
    climate[i] = Math.max(hotS, coldS);
    hot[i] = hotS >= coldS ? 1 : 0;
    kind[i] = hotS >= coldS ? (hotS > 0 ? 1 : 0) : 2;
    if (traits[i].climate === 'arid') { kind[i] = 3; climate[i] = Math.max(0.55, hotS); }
    const af = affinities(traits[i]);
    aff.set([af.water, af.vector, af.animal, af.crowd, af.medical, af.airborne], i * 6);
    detMul[i] = traits[i].social === 'reserved' ? 1.3 : traits[i].social === 'social' ? 0.9 : 1;
    const dens = c.pop / Math.max(1, c.area);
    const x = Math.min(1, Math.max(0, (Math.log10(Math.max(1, dens)) - 0.3) / 2.6));
    densF[i] = (0.6 + 0.8 * x) * (0.85 + 0.3 * (c.urban / 100)) * (traits[i].social === 'social' ? 1.15 : traits[i].social === 'reserved' ? 0.82 : 1);
    hcLeth[i] = 1.5 - (c.hc / 100) * 0.9;
  });
  return { countries, index, n, totalPop, capShare, landNb, airOut, seaOut, paxDay, seaDay, climate, hot, densF, hcLeth, kind, aff, detMul, traits };
}

export const WORLD: World = buildWorld((data as { countries: CountryData[] }).countries);
export const DATA_SOURCE: string = (data as { source: string }).source;
