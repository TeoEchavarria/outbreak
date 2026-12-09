import { CENTER } from './geo';
import { next } from './rng';
import type { GameState } from './types';
import { WORLD as W } from './world';

/** Modelo visual del trafico aereo y maritimo. No afecta a la simulacion. */
export interface Vehicle {
  id: number;
  kind: 'air' | 'sea' | 'land';
  from: number;
  to: number;
  t: number; // 0..1
  dur: number; // segundos a velocidad 1
  infected: boolean;
  cure?: boolean; // avion azul de la cura
  real: boolean; // contagio real del motor: al llegar estalla
  px: number; py: number; // ultima posicion (mapa)
  ang: number;
}
export interface Trail { from: number; to: number; age: number }
export const TRAIL_MAX = 15, TRAIL_LIFE = 2.5; // estelas A->B de aviones infectados (fade en segundos reales)
export interface Burst { x: number; y: number; c: number; age: number; kind: Vehicle['kind'] }

const N = W.n;
const byAir = [...W.countries.keys()].sort((a, b) => W.countries[b].air - W.countries[a].air);
export const AIR_HUBS = byAir.slice(0, 52);
export const PORT_HUBS = [...W.countries.keys()]
  .filter((i) => !W.countries[i].landlocked)
  .sort((a, b) => W.capShare[b] - W.capShare[a])
  .slice(0, 40);

function cumulative(ids: number[], w: (i: number) => number): number[] {
  const out: number[] = []; let s = 0;
  for (const i of ids) { s += w(i); out.push(s); }
  return out;
}
const ALL = [...W.countries.keys()];
const airSrcCum = cumulative(ALL, (i) => W.paxDay[i] ** 0.8 + 1);
const seaSrcCum = cumulative(ALL, (i) => (W.seaDay[i] > 0 ? Math.sqrt(W.seaDay[i]) + 1 : 0));

function sample(ids: number[], cum: number[], u: number): number {
  const x = u * cum[cum.length - 1];
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
  return ids[lo];
}
/** Destino segun la red de rutas del pais de origen (no todos conectan con todos). */
function pickRoute(r: { to: Int32Array; sh: Float32Array }, u: number): number {
  let acc = 0;
  for (let k = 0; k < r.to.length; k++) { acc += r.sh[k]; if (u <= acc) return r.to[k]; }
  return r.to[r.to.length - 1];
}

export function arcPoint(v: { kind: Vehicle['kind']; from: number; to: number }, t: number): { x: number; y: number; ang: number } {
  const [x0, y0] = CENTER[v.from], [x1, y1] = CENTER[v.to];
  const dx = x1 - x0, dy = y1 - y0, dist = Math.hypot(dx, dy) || 1;
  const bend = (v.kind === 'air' ? 0.2 : v.kind === 'sea' ? 0.07 : 0.03) * dist;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 - bend;
  const u = 1 - t;
  const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
  const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
  const tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
  const ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
  return { x, y, ang: Math.atan2(ty, tx) };
}

export class Traffic {
  vehicles: Vehicle[] = [];
  bursts: Burst[] = [];
  trails: Trail[] = [];
  private lastRoute = 0;
  private lastCure = 0;
  private accAir = 0;
  private accSea = 0;
  private id = 1;
  private rnd = { seed: 12345 };

  reset() { this.vehicles = []; this.bursts = []; this.trails = []; this.lastRoute = 0; this.lastCure = 0; }

  private make(kind: Vehicle['kind'], from: number, to: number, infected: boolean, real: boolean): Vehicle {
    const [x0, y0] = CENTER[from], [x1, y1] = CENTER[to];
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const dur = kind === 'air' ? 2.6 + dist / 110 : kind === 'sea' ? 6 + dist / 45 : 1.8;
    const v: Vehicle = { id: this.id++, kind, from, to, t: 0, dur, infected, real, px: x0, py: y0, ang: 0 };
    return v;
  }

  update(dt: number, g: GameState | null, speed: number) {
    const eff = speed <= 0 ? 0 : Math.min(speed, 4);
    // rafagas de explosion avanzan en tiempo real
    for (const b of this.bursts) b.age += dt;
    this.bursts = this.bursts.filter((b) => b.age < 1.1);
    for (const tr of this.trails) tr.age += dt;
    this.trails = this.trails.filter((tr) => tr.age < TRAIL_LIFE);
    if (eff === 0) return;
    const r = this.rnd;
    // contagios reales del motor -> vehiculos infectados
    if (g) {
      for (const rt of g.routes) {
        if (rt.id <= this.lastRoute) continue;
        this.lastRoute = rt.id;
        this.vehicles.push(this.make(rt.kind, rt.from, rt.to, true, true));
        if (rt.kind === 'air' && rt.from >= 0) { this.trails.push({ from: rt.from, to: rt.to, age: 0 }); if (this.trails.length > TRAIL_MAX) this.trails.shift(); }
      }
    }
    if (g) {
      for (const f of g.cureFlights ?? []) {
        if (f.id <= this.lastCure) continue;
        this.lastCure = f.id;
        const v = this.make('air', f.from, f.to, false, false);
        v.cure = true; v.dur = Math.max(3, f.arrive - f.t); // 1 dia = 1 s a velocidad 1x
        this.vehicles.push(v);
      }
    }
    // trafico ambiental
    this.accAir += dt * eff * 5.5;
    this.accSea += dt * eff * 2.2;
    while (this.accAir >= 1) {
      this.accAir -= 1;
      const a = sample(ALL, airSrcCum, next(r));
      const rt = W.airOut[a];
      if (!rt.to.length) continue;
      const b = pickRoute(rt, next(r));
      if (g && (g.countries[a].airClosed || g.countries[b].airClosed)) continue;
      this.vehicles.push(this.make('air', a, b, this.sick(g, a, 'air'), false));
    }
    while (this.accSea >= 1) {
      this.accSea -= 1;
      const a = sample(ALL, seaSrcCum, next(r));
      const rt = W.seaOut[a];
      if (!rt.to.length) continue;
      const best = pickRoute(rt, next(r));
      if (g && (g.countries[a].seaClosed || g.countries[best].seaClosed)) continue;
      this.vehicles.push(this.make('sea', a, best, this.sick(g, a, 'sea'), false));
    }
    // avance
    for (const v of this.vehicles) {
      v.t += (dt * eff) / v.dur;
      const p = arcPoint(v, Math.min(1, v.t));
      v.px = p.x; v.py = p.y; v.ang = p.ang;
      if (v.t >= 1 && v.real) this.bursts.push({ x: CENTER[v.to][0], y: CENTER[v.to][1], c: v.to, age: 0, kind: v.kind });
    }
    this.vehicles = this.vehicles.filter((v) => v.t < 1);
    if (this.vehicles.length > 260) this.vehicles.splice(0, this.vehicles.length - 260);
  }

  /** Un vehiculo ambiental sale infectado con probabilidad 1-(1-f)^N: f = fraccion infectada del pais de origen, N = ocupantes. */
  private sick(g: GameState | null, from: number, kind: 'air' | 'sea'): boolean {
    if (!g) return false;
    const c = g.countries[from];
    if (c.i < 1) return false;
    const f = c.i / Math.max(1, c.s + c.i);
    const vis = Math.min(1, g.stats.severity / 10);
    return next(this.rnd) < infectedVehicleProb(f, vis, kind);
  }
}

/** Probabilidad de que un avion (150 pasajeros) o barco (400 personas) salga con algun infectado a bordo. */
export function infectedVehicleProb(f: number, vis: number, kind: 'air' | 'sea'): number {
  const q = Math.min(1, Math.max(0, f) * (1 - 0.85 * Math.min(1, Math.max(0, vis)))); // los enfermos visibles viajan menos
  return 1 - Math.pow(1 - q, kind === 'air' ? 150 : 400);
}

export const TRAFFIC = new Traffic();
export { N as COUNTRY_COUNT };
