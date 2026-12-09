import { chance, next, pick } from './rng';
import { ABILITIES } from './abilities';
import { MUT_COOLDOWN, MUT_FIRST_DAY, MUT_WINDOW, involveCost, mutProbability, SPREAD, spreadGate, C_MAX, dnaFlow, dnaShape, dnaT0, JUMP_RECOVERY, jumpFactor, LMIN_DEFAULT, terminalPressure, intensity, progressX, stepCost } from './balance';
import { levelById, PATHOGENS, objectiveProgress, type PathogenType, type Special } from './levels';
import type { Bubble, CState, Difficulty, GameState, Totals } from './types';
import { scoreOf } from './score';
import { inheritAllowed, p0Of } from './modes';
import { CARD_DECK, REGIONS, WORLD_EVENTS, regionMods, validateCard, type ActiveEvent } from './worldEvents';
import { UPGRADES, UPGRADE_BY_ID, computeStats } from './upgrades';
import { FAMILY_OF, familyOf, forkSiblings } from './families';
import { familyAff, geneFamilyW } from './traits';
import type { World } from './world';

export const DIFFICULTY: Record<Difficulty, { cure: number; detect: number; measures: number; points: number; dna: number; score: number }> = {
  casual: { cure: 0.7, detect: 1.4, measures: 0.7, points: 0, dna: 1.3, score: 0.7 },
  normal: { cure: 1, detect: 1, measures: 1, points: 0, dna: 1, score: 1 },
  brutal: { cure: 1.25, detect: 0.8, measures: 1.2, points: 0, dna: 0.85, score: 1.6 },
};

const CURE_BASE_DAYS = 345;
const LETH_SCALE = 0.55; // ritmo de las muertes
const BETA_SCALE = 0.21; // ritmo general del contagio (ajustado para ~15 min por partida a 1x) // dias para completar la cura con todo el mundo alerta (normal)
const AWARE_START = 0.04; // fraccion de capacidad cientifica alertada que inicia la investigacion
const KILL_THRESHOLD = 2000000; // sobrevivientes con los que la humanidad se da por extinta

export interface NewGameOptions {
  name: string;
  startId: string;
  difficulty: Difficulty;
  autoCollect: boolean;
  seed?: number;
  startDate?: number;
  level?: number; // 1..n, 0/undefined = partida libre
  pathogen?: PathogenType;
}

export function newGame(W: World, o: NewGameOptions): GameState {
  const lv = o.level ? levelById(o.level) : undefined;
  const pt = PATHOGENS[lv?.type ?? o.pathogen ?? 'virus'];
  const diff = lv?.difficulty ?? o.difficulty;
  const D0 = DIFFICULTY[diff];
  const countries: CState[] = W.countries.map((c) => ({
    s: c.pop, i: 0, d: 0, detected: false, measures: 0,
    airClosed: false, seaClosed: false, landClosed: false, first: -1,
    airUntil: -1, seaUntil: -1, landUntil: -1, airCool: -1, seaCool: -1, landCool: -1,
  }));
  const g: GameState = {
    v: 3,
    seed: o.seed ?? (Math.random() * 2 ** 32) | 0,
    tick: 0,
    startDate: o.startDate ?? Date.now(),
    difficulty: diff,
    autoCollect: o.autoCollect,
    startId: o.startId,
    name: o.name.trim() || 'Patógeno X',
    upgrades: [...pt.free],
    points: p0Of(lv?.type ?? o.pathogen ?? 'virus') + D0.points + (lv?.mods?.points ?? 0),
    stats: computeStats(pt.free, pt.base, lv?.type ?? o.pathogen ?? 'virus'),
    countries,
    cure: { started: false, progress: 0, rate: 0, startTick: -1 },
    awareness: 0,
    totals: { s: 0, i: 0, d: 0, infectedCountries: 0, detectedCountries: 0 },
    status: 'playing',
    reason: '',
    score: 0,
    news: [],
    bubbles: [],
    routes: [],
    history: [],
    nextId: 1,
    flags: {},
    level: lv?.id ?? 0,
    pathogen: lv?.type ?? o.pathogen ?? 'virus',
    baseFx: { ...pt.base },
    params: {
      cure: D0.cure * pt.cure * (lv?.mods?.cure ?? 1),
      detect: D0.detect * (lv?.mods?.detect ?? 1),
      measures: D0.measures * (lv?.mods?.measures ?? 1),
      dna: D0.dna * (lv?.mods?.dna ?? 1),
      score: D0.score,
    },
  };
  const si = W.index.get(o.startId) ?? 0;
  countries[si].s -= 1;
  countries[si].i = 1;
  countries[si].first = 0;
  g.totals = computeTotals(g);
  log(g, 'start', { c: o.startId });
  spawnBubble(g, W, si, true);
  return g;
}

function computeTotals(g: GameState): Totals {
  let s = 0, i = 0, d = 0, ic = 0, dc = 0;
  for (const c of g.countries) {
    s += c.s; i += c.i; d += c.d;
    if (c.i >= 0.5 || c.d >= 0.5) ic++;
    if (c.detected) dc++;
  }
  return { s, i, d, infectedCountries: ic, detectedCountries: dc };
}

function log(g: GameState, k: string, p: Record<string, string | number> = {}) {
  g.news.push({ t: g.tick, k, p });
  if (g.news.length > 80) g.news.splice(0, g.news.length - 80);
}

export const DNA_SCALE = 0.7; // ajuste global de escasez de burbujas (no se puede comprar todo)
/** ADN pasivo esperado por dia: derivada de la sigmoide (campana con pico en el medio juego) x actividad acotada (+ colonias). */
export function passiveDnaRate(tick: number, infectedCountries: number, structs: number, structDna: number, act = 0, par = 1000): number {
  const t0 = dnaT0(par);
  const activity = Math.max(0.6, Math.min(1.4, 0.6 + 0.8 * Math.min(1, infectedCountries / 60) + 4 * act));
  return dnaFlow(tick, 0, t0) * activity + structs * (0.18 + structDna) * Math.sqrt(Math.max(0.3, dnaShape(tick, t0)));
}

/** Logro interno: regala ADN una sola vez y lo anuncia. */
function award(g: GameState, key: string, n: number) {
  if (g.flags['aw_' + key]) return;
  g.flags['aw_' + key] = g.tick;
  g.points += n;
  g.dnaLast = { tick: g.tick, n };
  log(g, 'bonus', { n });
}

/** Visibilidad (0..1) de los sintomas para las autoridades. */
export function visibility(g: GameState): number {
  return Math.min(1, 0.0002 + (g.stats.severity * (1 - Math.min(0.8, g.stats.stealth))) / 10);
}

function spawnBubble(g: GameState, W: World, c: number, guaranteed = false) {
  if (g.bubbles.filter((x) => x.kind !== 'cure').length >= 10 && !guaranteed) return;
  // las burbujas rojas dan mas ADN cuanto mas grave (visible) es la enfermedad, y con el gen de impulso metabolico
  const extra = Math.floor(g.stats.severity / 6) + g.stats.bubbleBonus;
  const base = extra + (guaranteed ? 1 + (chance(g, 0.2) ? 1 : 0) : 1 + (chance(g, 0.3) ? 1 : 0) + Math.floor(g.totals.infectedCountries / 60));
  const b: Bubble = {
    id: g.nextId++, c, ox: (next(g) - 0.5) * 28, oy: (next(g) - 0.5) * 22,
    value: g.autoCollect ? Math.max(1, Math.round(base * 0.8)) : base, born: g.tick, ttl: g.autoCollect ? 2 : 28, auto: g.autoCollect || undefined,
  };
  g.bubbles.push(b);
  void W;
}

/** Efecto de reventar una burbuja azul de la cura: retrasa la investigacion y, con el gen catalitico, da 2-5 ADN. */
function popCure(g: GameState): number {
  g.cure.progress = Math.max(0, g.cure.progress - 1.2);
  const dna = g.stats.cureBubble > 0 ? 2 + Math.floor(next(g) * 4) : 0;
  g.points += dna;
  return dna;
}

export function collectBubble(g: GameState, id: number): number {
  const i = g.bubbles.findIndex((b) => b.id === id);
  if (i < 0) return 0;
  const b = g.bubbles[i];
  g.bubbles.splice(i, 1);
  if (b.kind === 'cure') return popCure(g);
  g.points += b.value;
  return b.value;
}

/** Infecta un pais con `amount` personas (contagio natural o habilidad). Devuelve false si no habia a quien infectar. */
export function seedCountry(g: GameState, W: World, to: number, from: number, kind: 'air' | 'sea' | 'land', amount = 1): boolean {
  const B = g.countries[to];
  const a = Math.min(amount, B.s);
  if (a <= 0) return false;
  const wasNew = B.i < 0.5 && B.d < 0.5;
  B.s -= a; B.i += a;
  if (B.first < 0) B.first = g.tick;
  if (from >= 0) g.routes.push({ id: g.nextId++, from, to, kind, t: g.tick });
  if (wasNew) spawnBubble(g, W, to, true);
  const data = W.countries[to];
  if (!g.flags['r_' + data.region]) {
    g.flags['r_' + data.region] = g.tick;
    log(g, 'region', { c: data.id, r: data.region });
    award(g, 'r_' + data.region, 3);
  }
  return true;
}

/** Usa una habilidad activa de un tipo especial sobre un pais. Devuelve '' si salio bien o la clave del error. */
export function castAbility(g: GameState, W: World, id: string, to: number): string {
  const def = ABILITIES.find((x) => x.id === id && x.type === g.pathogen);
  if (!def) return 'invalid';
  if (g.status !== 'playing') return 'over';
  if (!g.upgrades.includes(def.needs)) return 'locked';
  if (g.tick < (g.abil?.[id] ?? 0)) return 'cooldown';
  if (g.points < def.dna) return 'noDna';
  const cs = g.countries, c = cs[to], v = g.stats, pw = v.abilPower;
  const infected: number[] = [];
  for (let k = 0; k < cs.length; k++) if (cs[k].i >= 1) infected.push(k);
  if (!c || infected.length === 0) return 'badTarget';
  const src = (preferNeighbors = false) => {
    if (preferNeighbors) { const nb = W.landNb[to].filter((n) => cs[n].i >= 1); if (nb.length) return pick(g, nb); }
    return pick(g, infected);
  };
  const data = W.countries[to];
  switch (def.target) {
    case 'infected': if (c.i < 1) return 'badTarget'; break;
    case 'any': if (c.s < 1) return 'badTarget'; break;
    case 'neighbor': if (c.s < 1 || !W.landNb[to].some((n) => cs[n].i >= 1)) return 'badTarget'; break;
    case 'dead': if (c.d < 1) return 'badTarget'; break;
  }
  switch (id) {
    case 'trojan': seedCountry(g, W, to, src(), 'air', 1 + Math.round(40 * pw)); break;
    case 'travel': seedCountry(g, W, to, src(), 'sea', 1 + Math.round(25 * pw)); break;
    case 'flight': seedCountry(g, W, to, src(), 'air', 1 + Math.round(25 * pw)); break;
    case 'horde': seedCountry(g, W, to, src(true), 'land', 150 * (1 + 4 * pw)); break;
    case 'reanimate': { const x = Math.min(c.s, c.d * Math.min(0.9, 0.15 + 0.3 * pw)); c.s -= x; c.i += x; break; }
    case 'colony': case 'lair': {
      g.structs = g.structs ?? [];
      if (g.structs.includes(to)) return 'badTarget';
      if (g.structs.length >= 8) return 'maxed';
      g.structs.push(to); break;
    }
    case 'rage': {
      const k = (c.s + c.i) * Math.min(0.5, 0.03 * (1 + 2 * pw));
      const fromS = Math.min(c.s, k); c.s -= fromS; c.i -= Math.min(c.i, k - fromS);
      c.d += k; g.points += Math.min(8, Math.round(Math.log10(1 + k) * 1.3)); break;
    }
    case 'meteor': seedCountry(g, W, to, src(), 'air', Math.max(1, c.s * 0.0025 * (1 + 4 * pw))); break;
    case 'align': g.boost = { ...(g.boost ?? {}), [to]: g.tick + Math.round(15 + 10 * pw) }; break;
    case 'shatter': { const k = c.i; c.d += k; c.i = 0; g.points += Math.min(10, Math.round(Math.log10(1 + k) * 1.2 * (1 + 0.3 * pw))); break; }
    default: return 'invalid';
  }
  g.points -= def.dna;
  g.abil = { ...(g.abil ?? {}), [id]: g.tick + Math.max(3, def.cd - v.abilCd) };
  log(g, 'abil_' + id, { c: data.id });
  g.totals = computeTotals(g);
  return '';
}

export function missingRequirements(g: GameState, id: string): string[] {
  const up = UPGRADE_BY_ID.get(id);
  // varios requisitos = caminos alternativos: basta con tener UNO de ellos
  if (!up || up.requires.length === 0 || up.requires.some((r) => g.upgrades.includes(r))) return [];
  return up.requires;
}

/** Coste efectivo: cada gen comprado (no las mutaciones gratis) encarece los siguientes (+1 ADN cada 2-3 genes). */
export function costOf(g: GameState, id: string): number {
  const up = UPGRADE_BY_ID.get(id);
  if (!up) return 0;
  const fam = familyOf(id);
  const owned = g.upgrades.filter((u) => u !== id && familyOf(u) === fam && g.spent?.[u] !== undefined).length;
  return stepCost(up.cost, owned, up.only ? 0 : (g.paid ?? 0));
}

/** Gen ya comprado que bloquea a este por pertenecer a la misma bifurcacion (o null). */
export function excludedBy(g: GameState, id: string): string | null {
  return forkSiblings(id).find((x) => g.upgrades.includes(x)) ?? null;
}

export function canBuy(g: GameState, id: string): boolean {
  const up = UPGRADE_BY_ID.get(id);
  return !!up && (!up.only || up.only === g.pathogen) && inheritAllowed(g.pathogen, id, up.cat === 'ability' && !up.only) && g.status === 'playing' && !g.upgrades.includes(id) && !excludedBy(g, id) && g.points >= costOf(g, id) && missingRequirements(g, id).length === 0;
}

export function buy(g: GameState, id: string): boolean {
  if (!canBuy(g, id)) return false;
  const price = costOf(g, id);
  g.points -= price;
  g.spent = { ...(g.spent ?? {}), [id]: price };
  if (!UPGRADE_BY_ID.get(id)?.only) g.paid = (g.paid ?? 0) + 1; // los genes de plaga especial no encarecen el resto
  g.upgrades.push(id);
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
  return true;
}

/** Se puede devolver un gen comprado si ningun otro gen comprado depende de el. */
export function canDevolve(g: GameState, id: string): boolean {
  if (g.status !== 'playing' || !g.upgrades.includes(id) || !g.spent || g.spent[id] === undefined) return false;
  return !g.upgrades.some((x) => UPGRADE_BY_ID.get(x)?.requires.includes(id));
}
export const DEVOLVE_REFUND = 0.75;

/** Involucion de un sintoma mutado gratis: sin reembolso, cuesta ADN creciente y no vuelve a mutar en un tiempo. */
export function canInvolve(g: GameState, id: string): boolean {
  if (g.status !== 'playing' || !g.mutated?.[id] || !g.upgrades.includes(id)) return false;
  return !g.upgrades.some((x) => UPGRADE_BY_ID.get(x)?.requires.includes(id)) && g.points >= involveCost(g.involutions ?? 0);
}
export function involve(g: GameState, id: string): boolean {
  if (!canInvolve(g, id)) return false;
  g.points -= involveCost(g.involutions ?? 0);
  g.involutions = (g.involutions ?? 0) + 1;
  const m = { ...g.mutated }; delete m[id]; g.mutated = m;
  g.mutCool = { ...(g.mutCool ?? {}), [id]: g.tick + MUT_COOLDOWN };
  g.upgrades = g.upgrades.filter((x) => x !== id);
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
  return true;
}

/** Mutacion espontanea de un sintoma (tirada por ventana). Devuelve el id mutado o null. */
export function mutateSymptom(g: GameState): string | null {
  if (g.tick < MUT_FIRST_DAY || g.tick % MUT_WINDOW !== 0) return null;
  const frac = (g.totals.i + g.totals.d) / Math.max(1, g.totals.s + g.totals.i + g.totals.d);
  if (frac < 0.003) return null; // no muta mientras el brote es diminuto (evita extincion/alarma prematura)
  const all = UPGRADES.filter((x) => x.cat === 'symptom' && !x.only);
  const active = all.filter((x) => g.upgrades.includes(x.id)).length;
  const mGen = (g.upgrades.includes('mutation') ? 1 : 0) + (g.upgrades.includes('fastmut') ? 1 : 0);
  if (!chance(g, mutProbability(mGen, active, all.length))) return null;
  const early = Math.min(1, frac / 0.3); // los sintomas letales casi no mutan hasta que el brote esta extendido
  const pool = all.filter((x) => !g.upgrades.includes(x.id) && !excludedBy(g, x.id) && missingRequirements(g, x.id).length === 0 && (g.mutCool?.[x.id] ?? 0) <= g.tick && inheritAllowed(g.pathogen, x.id, false));
  if (!pool.length) return null;
  // al principio los sintomas muy letales pesan menos (evita partidas injustas)
  const w = pool.map((x) => 1 / (1 + (1 - early) * (3000 * (x.fx.lethality ?? 0) + 1.5 * (x.fx.severity ?? 0))));
  let r = next(g) * w.reduce((a, b) => a + b, 0), up = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { up = pool[i]; break; } }
  g.upgrades.push(up.id);
  g.mutated = { ...(g.mutated ?? {}), [up.id]: g.tick };
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
  log(g, 'symMut', { u: up.id });
  return up.id;
}
export function devolve(g: GameState, id: string): boolean {
  if (!canDevolve(g, id)) return false;
  g.points += Math.round(g.spent![id] * (DEVOLVE_REFUND + g.stats.refundBonus));
  const rest = { ...g.spent }; delete rest[id]; g.spent = rest;
  g.upgrades = g.upgrades.filter((x) => x !== id);
  if (!UPGRADE_BY_ID.get(id)?.only) g.paid = Math.max(0, (g.paid ?? 1) - 1);
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
  return true;
}

/** Cierres temporales: se cierra un tiempo, se reevalua y se reabre si la crisis se calma (o por presion economica). */
function closeBorders(g: GameState, W: World, a: number, ratio: number) {
  const c = g.countries[a], data = W.countries[a], D = g.params;
  const wealth = 0.3 + data.hc / 100;
  const tol = 0.6 + data.hc / 100; // los paises ricos sostienen cierres mas largos
  const severe = ratio > 4e-4;
  const dur = () => Math.round((35 + next(g) * 70) * tol);
  const big = data.pop > 8e6;
  // aire
  if (!c.airClosed) {
    if (g.tick >= c.airCool && c.measures > 0.25 && chance(g, 0.014 * wealth * D.measures)) {
      c.airClosed = true; c.airUntil = g.tick + dur();
      if (big) log(g, 'airClosed', { c: data.id });
    }
  } else if (g.tick >= c.airUntil) {
    if (severe && chance(g, 0.5)) c.airUntil = g.tick + Math.round(15 + next(g) * 30);
    else { c.airClosed = false; c.airCool = g.tick + 20; if (data.pop > 20e6) log(g, 'airOpened', { c: data.id }); }
  }
  // mar
  if (!data.landlocked) {
    if (!c.seaClosed) {
      if (g.tick >= c.seaCool && c.measures > 0.35 && chance(g, 0.01 * wealth * D.measures)) {
        c.seaClosed = true; c.seaUntil = g.tick + dur();
        if (data.pop > 20e6) log(g, 'seaClosed', { c: data.id });
      }
    } else if (g.tick >= c.seaUntil) {
      if (severe && chance(g, 0.5)) c.seaUntil = g.tick + Math.round(15 + next(g) * 30);
      else { c.seaClosed = false; c.seaCool = g.tick + 20; if (data.pop > 20e6) log(g, 'seaOpened', { c: data.id }); }
    }
  }
  // tierra
  if (data.borders.length > 0) {
    if (!c.landClosed) {
      if (g.tick >= c.landCool && c.measures > 0.3 && chance(g, 0.012 * wealth * D.measures)) {
        c.landClosed = true; c.landUntil = g.tick + dur();
        if (data.pop > 20e6) log(g, 'landClosed', { c: data.id });
      }
    } else if (g.tick >= c.landUntil) {
      if (severe && chance(g, 0.5)) c.landUntil = g.tick + Math.round(15 + next(g) * 30);
      else { c.landClosed = false; c.landCool = g.tick + 20; if (data.pop > 20e6) log(g, 'landOpened', { c: data.id }); }
    }
  }
}

/** Modificadores por pais de los sintomas segun su familia (se recalculan solo si cambian los genes; no se guardan). */
interface CountryMods { n: number; totL: number; totI: number; lm: Float64Array; im: Float64Array }
const MODS = new WeakMap<GameState, CountryMods>();
export function countryMods(g: GameState, W: World): CountryMods {
  const hit = MODS.get(g);
  if (hit && hit.n === g.upgrades.length) return hit;
  const L = new Float64Array(W.n), I = new Float64Array(W.n);
  let totL = 0, totI = 0;
  for (const id of g.upgrades) {
    const up = UPGRADE_BY_ID.get(id);
    if (!up) continue;
    const l = up.fx.lethality ?? 0, i = up.fx.infectivity ?? 0;
    if (!l && !i) continue;
    totL += l; totI += i;
    const fam = FAMILY_OF[id];
    const has = !!geneFamilyW(id);
    for (let a = 0; a < W.n; a++) { const m = has ? familyAff(fam, W.traits[a]) : 1; L[a] += l * m; I[a] += i * m; }
  }
  const lm = new Float64Array(W.n), im = new Float64Array(W.n);
  for (let a = 0; a < W.n; a++) { lm[a] = totL > 0 ? L[a] / totL : 1; im[a] = totI > 0 ? I[a] / totI : 1; }
  const r = { n: g.upgrades.length, totL, totI, lm, im };
  MODS.set(g, r);
  return r;
}

/** Avanza un dia de simulacion. */
export function step(g: GameState, W: World): void {
  if (g.status !== 'playing') return;
  const n = W.n, D = g.params;
  const sp: Special = PATHOGENS[g.pathogen as PathogenType]?.sp ?? {};
  g.tick++;
  g.pops = [];
  if (sp.leapEvery && g.tick % sp.leapEvery === 0) {
    g.baseFx.infectivity = (g.baseFx.infectivity ?? 0) + 0.012;
    g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
    log(g, 'leap');
  }
  const v = { ...g.stats };
  const mods = countryMods(g, W);
  const rm = regionMods(g.evs, g.tick);
  // pulso de trade-off: u(t+1) = rho*u(t); sobrecarga = +contagio/-sigilo, latencia = -letalidad/-deteccion
  let lethMul = 1;
  if (g.pulse) {
    g.pulse.u *= PULSE_RHO;
    if (g.pulse.u < 0.03) g.pulse = undefined;
    else if (g.pulse.kind === 'surge') { rm.global.spread *= 1 + 0.6 * g.pulse.u; rm.global.detect *= 1 + 0.9 * g.pulse.u; }
    else { lethMul = 1 - 0.7 * g.pulse.u; rm.global.detect *= 1 - 0.5 * g.pulse.u; }
  }
  if (sp.airBoost) v.air += sp.airBoost;
  if (sp.lethalRamp) v.lethality += Math.min(0.02, g.tick * sp.lethalRamp);
  if (sp.lateKill && g.totals.i + g.totals.d < sp.lateKill * W.totalPop) v.lethality = 0;
  const vis = visibility(g);
  const cs = g.countries;
  const prevInfected = g.totals.infectedCountries;
  const infectedBefore = new Uint8Array(n);
  for (let a = 0; a < n; a++) infectedBefore[a] = cs[a].i >= 0.5 || cs[a].d >= 0.5 ? 1 : 0;

  // --- dinamica interna de cada pais ---
  let dayInf = 0, dayDead = 0;
  for (let a = 0; a < n; a++) {
    const c = cs[a], data = W.countries[a];
    if (c.i < 1e-4) continue;
    const alive = c.s + c.i;
    if (alive <= 0) continue;
    const f = c.i / alive;
    let climate = 0;
    if (W.climate[a] > 0 && !sp.noClimate) {
      const k = W.kind[a];
      const res = k === 1 ? v.heatRes : k === 2 ? v.coldRes : k === 3 ? v.aridRes + v.heatRes * 0.5 : 0;
      climate = Math.min(1, Math.max(0, W.climate[a] - res)) * 0.7;
    }
    const ax = a * 6;
    const chan = v.water * W.aff[ax] + v.vector * W.aff[ax + 1] + v.animal * W.aff[ax + 2] + v.crowd * W.aff[ax + 3] + v.medical * W.aff[ax + 4] + v.airborne * W.aff[ax + 5];
    const snow = sp.snowball ? 1 + sp.snowball * ((g.totals.i + g.totals.d) / W.totalPop) : 1;
    const loc = (g.structs?.includes(a) ? 1 + v.structBoost : 1) * (g.boost && g.boost[a] > g.tick ? 2 : 1);
    const infA = v.infectivity + mods.totI * (mods.im[a] - 1);
    const evSp = rm.global.spread * (rm.byRegion[data.region]?.spread ?? 1);
    const beta = BETA_SCALE * evSp * loc * (infA + chan) * snow * W.densF[a] * (1 - climate) * (1 - 0.7 * c.measures * (1 - Math.min(0.8, v.evade)));
    const newI = c.s * (1 - Math.exp(-beta * f));
    c.s -= newI; c.i += newI; dayInf += newI;
    const lethA = v.lethality > 0 ? Math.max(0, v.lethality + mods.totL * (mods.lm[a] - 1)) * lethMul : 0;
    if (lethA > 0) {
      const collapse = 1 + 0.8 * Math.min(1, Math.max(0, (f - 0.15) / 0.5));
      const killed = c.i * (1 - Math.exp(-LETH_SCALE * lethA * (sp.ignoreHealth ? 1 : W.hcLeth[a]) * collapse));
      c.i -= killed; c.d += killed; dayDead += killed;
      const rev = Math.min(0.95, (sp.revive ?? 0) + v.revive);
      if (rev > 0) { const bites = Math.min(c.s, killed * rev * 2); c.s -= bites; c.i += bites; } // los muertos muerden: infectan a sanos sin restar muertes
    }
    if (c.s < 0) c.s = 0;
    // deteccion y medidas
    const known = (c.d + c.i * vis) * rm.global.detect;
    const thr = Math.max(25, data.pop * 3e-6) * (1.45 - data.hc / 100) * D.detect * W.detMul[a];
    if (!c.detected && known >= thr) {
      c.detected = true;
      if (data.pop > 3e6 || g.totals.detectedCountries < 8) log(g, 'detected', { c: data.id });
    }
    if (c.detected) {
      const ratio = known / data.pop;
      const target = Math.min(1, ratio / 1.5e-4) * (0.35 + 0.65 * (data.hc / 100)) * D.measures * rm.global.measures;
      c.measures += (Math.min(1, target) - c.measures) * 0.06;
      closeBorders(g, W, a, ratio);
    }
  }

  g.daily = { inf: dayInf, dead: dayDead };

  // --- propagacion entre paises ---
  const seeded: { to: number; from: number; kind: 'air' | 'sea' | 'land' }[] = [];
  const travel = 1 - 0.85 * vis; // los enfermos viajan menos
  const J = (g.jumps ??= {});
  for (const k in J) { J[k] *= JUMP_RECOVERY; if (J[k] < 0.05) delete J[k]; }
  const leak = () => v.smuggle > 0 && next(g) < v.smuggle * 0.4;
  for (let a = 0; a < n; a++) {
    const A = cs[a];
    if (A.i < 1) continue;
    const f = A.i / (A.s + A.i);
    const open = 1 - 0.55 * A.measures; // el miedo y los controles reducen los viajes aunque no haya cierre
    // aire
    if (!A.airClosed || sp.ignoreAirClosed || leak()) {
      const T = spreadGate('air', f) * SPREAD.air.lmax * W.paxDay[a] * 0.03 * v.air * travel * open * rm.global.air * rm.global.clean * jumpFactor('air', J[a + 'a'] ?? 0);
      if (T > 0) {
        const R = W.airOut[a];
        for (let k = 0; k < R.to.length; k++) {
          const b = R.to[k], B = cs[b];
          if (B.i >= 0.5 || B.d >= 0.5 || B.s < 1) continue;
          if (B.airClosed && !sp.ignoreAirClosed && !leak()) continue;
          if (chance(g, 1 - Math.exp(-T * R.sh[k]))) seeded.push({ to: b, from: a, kind: 'air' });
        }
      }
    }
    // mar
    if ((!A.seaClosed || leak()) && W.seaDay[a] > 0) {
      const T = spreadGate('sea', f) * SPREAD.sea.lmax * W.seaDay[a] * 0.012 * v.sea * travel * open * rm.global.sea * rm.global.clean * jumpFactor('sea', J[a + 's'] ?? 0);
      const R = W.seaOut[a];
      for (let k = 0; k < R.to.length; k++) {
        const b = R.to[k], B = cs[b];
        if (B.i >= 0.5 || B.d >= 0.5 || B.s < 1) continue;
        if (B.seaClosed && !leak()) continue;
        if (chance(g, 1 - Math.exp(-T * R.sh[k]))) seeded.push({ to: b, from: a, kind: 'sea' });
      }
    }
    // tierra
    if (!A.landClosed || leak()) {
      for (const b of W.landNb[a]) {
        const B = cs[b];
        if (B.i >= 0.5 || B.d >= 0.5 || B.s < 1) continue;
        if (B.landClosed && !leak()) continue;
        if (chance(g, 1 - Math.exp(-spreadGate('land', f) * SPREAD.land.lmax * v.land * travel * open * rm.global.clean * jumpFactor('land', J[a + 'l'] ?? 0)))) seeded.push({ to: b, from: a, kind: 'land' });
      }
    }
  }
  for (const sd of seeded) {
    const B = cs[sd.to];
    if (B.i >= 0.5 || B.s < 1) continue;
    seedCountry(g, W, sd.to, sd.from, sd.kind, 1);
    const jk = sd.from + sd.kind[0]; J[jk] = (J[jk] ?? 0) + 1;
  }
  g.routes = g.routes.filter((r) => g.tick - r.t < 6);

  // --- totales y noticias ---
  const t = (g.totals = computeTotals(g));
  const tp = W.totalPop;
  if (t.d >= 1 && !g.flags.firstDeath) { g.flags.firstDeath = g.tick; log(g, 'firstDeath'); award(g, 'death', 3); }
  for (const [key, frac] of [['inf1', 0.01], ['inf10', 0.1], ['inf50', 0.5], ['inf90', 0.9]] as const) {
    if (!g.flags[key] && (t.i + t.d) / tp >= frac) { g.flags[key] = g.tick; log(g, key); award(g, key, frac >= 0.5 ? 12 : frac >= 0.1 ? 8 : 5); }
  }
  for (const [key, th] of [['dead1m', 1e6], ['dead100m', 1e8], ['dead1b', 1e9], ['dead4b', 4e9]] as const) {
    if (!g.flags[key] && t.d >= th) { g.flags[key] = g.tick; log(g, key); }
  }
  if (t.infectedCountries > prevInfected && t.infectedCountries === n && !g.flags.allCountries) {
    g.flags.allCountries = g.tick; log(g, 'allCountries'); award(g, 'all', 10);
  }

  // --- investigacion de la cura ---
  let aware = 0;
  for (let a = 0; a < n; a++) {
    const c = cs[a];
    if (c.detected) aware += W.capShare[a] * ((c.s + c.i) / W.countries[a].pop);
  }
  g.awareness = aware;
  if (!g.cure.started && aware >= AWARE_START) {
    g.cure.started = true; g.cure.startTick = g.tick; log(g, 'cureStart'); award(g, 'cure', 4);
  }
  if (g.cure.started) {
    const fear = 1 + 2 * (t.d / tp);
    let rate = (100 / CURE_BASE_DAYS) * (0.35 + 1.65 * Math.min(1, aware * 1.2)) * fear * D.cure;
    rate /= 1 + 1.6 * v.drugRes;
    rate *= 1 - Math.min(0.85, v.antiCure);
    rate *= rm.global.cure;
    if (!sp.lateKill) {
      const lv0 = g.level ? levelById(g.level) : undefined;
      const lmin = lv0?.mods?.lmin ?? LMIN_DEFAULT;
      if (!lv0 || (lv0.objective.kind !== 'deadPct' && lv0.objective.kind !== 'extinction')) rate *= terminalPressure(g.cure.progress / 100, (g.totals.i + g.totals.d) / W.totalPop, v.lethality, lmin);
    }
    g.cure.rate = rate;
    g.cure.progress = Math.min(100, g.cure.progress + rate);
    for (const m of [25, 50, 75]) {
      if (g.cure.progress >= m && !g.flags['cure' + m]) { g.flags['cure' + m] = g.tick; log(g, 'cure' + m); }
      else if (g.cure.progress < m - 3 && g.flags['cure' + m]) delete g.flags['cure' + m]; // retroceso real: el hito se vuelve a armar (sin spam por fluctuaciones)
    }
  }

  // --- aviones azules de la cura: viajan a paises infectados y, al aterrizar, dejan una burbuja azul ---
  if (g.cure.started) {
    const detected: number[] = [];
    for (let a2 = 0; a2 < n; a2++) if (cs[a2].detected && cs[a2].s + cs[a2].i > 1) detected.push(a2);
    const targets: number[] = [];
    for (let a2 = 0; a2 < n; a2++) if (cs[a2].i >= 1) targets.push(a2);
    // maximo de aviones a la vez: proporcional a la gente viva y al avance de la cura (siempre al menos 1)
    const aliveFrac = Math.max(0, (t.s + t.i) / tp);
    const cap = Math.max(1, Math.round(8 * aliveFrac * (g.cure.progress / 100)));
    if (detected.length && targets.length && (g.cureFlights?.length ?? 0) < cap && chance(g, 0.03 + 0.08 * (g.cure.progress / 100))) {
      const dur = 5 + Math.floor(next(g) * 4);
      (g.cureFlights ??= []).push({ id: g.nextId++, from: pick(g, detected), to: pick(g, targets), t: g.tick, arrive: g.tick + dur });
    }
  }
  if (g.cureFlights?.length) {
    const land = g.cureFlights.filter((f) => f.arrive <= g.tick);
    g.cureFlights = g.cureFlights.filter((f) => f.arrive > g.tick);
    for (const f of land) {
      if (cs[f.to].i < 1 || g.bubbles.filter((x) => x.kind === 'cure').length >= 6) continue;
      g.bubbles.push({ id: g.nextId++, c: f.to, ox: (next(g) - 0.5) * 28, oy: (next(g) - 0.5) * 22, value: 0, kind: 'cure', born: g.tick, ttl: 12 }); // las azules NO se autorreviertan: exigen decision del jugador
      if (W.countries[f.to].pop > 30e6) log(g, 'cureBubble', { c: W.countries[f.to].id });
    }
  }

  // --- ADN pasivo: el patogeno tambien genera puntos con el tiempo ---
  const act = Math.log10(1 + dayInf + 10 * dayDead) * 0.005 * (1 + v.severity / 10 + v.lethality * 15); // infectar y matar tambien da ADN
  const par = Math.max(1000, g.level ? (levelById(g.level)?.par ?? 1000) : 1000); // duracion esperada: el pico de intensidad cae en el medio real de la partida
  const xp = progressX(g.tick, par, (t.i + t.d) / W.totalPop, g.cure.progress);
  const inten = intensity(xp);
  // --- eventos del mundo: mas frecuentes en el medio juego; potencian o penalizan cualidades que tienes ---
  g.evs = (g.evs ?? []).filter((e) => e.until > g.tick);
  if (t.infectedCountries > 0 && g.tick - (g.evLast ?? -99) >= 14 && g.evs.filter((e) => e.kind === 'event').length < 2 && chance(g, 0.03 * inten)) {
    const pool = WORLD_EVENTS.flatMap((ev) => { const fit = ev.fit(v); return Array(fit !== 0 ? 3 : 1).fill(ev); });
    const ev = pick(g, pool);
    const fit = ev.fit(v);
    const region = ev.scope === 'region' ? pick(g, [...REGIONS]) : undefined;
    const mods = fit > 0 ? ev.up : fit < 0 ? ev.down : undefined;
    g.evLast = g.tick;
    g.evs.push({ id: ev.id, until: g.tick + ev.L, region, mods: mods ?? {}, kind: 'event', fit });
    log(g, 'wev', { e: ev.id, r: region ?? '', f: fit });
  }
  // --- tarjetas de decision global en los hitos del avance (se eligen con el juego en pausa) ---
  for (const [i, th] of [[0, 0.22], [1, 0.5], [2, 0.78]] as const) {
    if (!g.sandbox && !g.flags['card' + i] && xp >= th && t.infectedCountries > 0 && !g.card) { g.flags['card' + i] = g.tick; g.card = { deck: i % CARD_DECK.length }; break; }
  }
  g.dnaRate = passiveDnaRate(g.tick, t.infectedCountries, g.structs?.length ?? 0, v.structDna, act, par) * Math.max(0, 1 - g.points / C_MAX) * D.dna;
  g.dnaAcc = (g.dnaAcc ?? 0) + g.dnaRate;
  if (g.dnaAcc >= 1) { const w = Math.floor(g.dnaAcc); g.dnaAcc -= w; g.points += w; g.dnaPassive = (g.dnaPassive ?? 0) + w; }

  // --- puntos de ADN (burbujas) ---
  if (t.infectedCountries > 0) {
    const p = (0.1 + 0.004 * Math.min(25, t.infectedCountries)) * Math.max(0.1, dnaShape(g.tick, dnaT0(par))) * DNA_SCALE * D.dna * (g.points >= C_MAX ? 0.2 : 1);
    if (chance(g, p)) {
      const cand: number[] = [];
      for (let a = 0; a < n; a++) if (cs[a].i >= 1) cand.push(a);
      if (cand.length) spawnBubble(g, W, pick(g, cand));
    }
  }
  const liveBubbles: Bubble[] = [];
  for (const b of g.bubbles) {
    if (g.tick - b.born < b.ttl) { liveBubbles.push(b); continue; }
    if (b.auto) { // recoleccion automatica: la burbuja se ve en el mapa y revienta sola
      if (b.kind === 'cure') popCure(g); else g.points += b.value;
      (g.pops ??= []).push({ id: b.id, c: b.c, ox: b.ox, oy: b.oy, value: b.value, kind: b.kind });
    } else if (b.kind === 'cure') g.cure.progress = Math.min(100, g.cure.progress + 1.5); // la cura llego a un pais infectado y nadie la freno
  }
  g.bubbles = liveBubbles;

  mutateSymptom(g);

  // --- hipermutacion ---
  if (g.upgrades.includes('mutation') && chance(g, 0.02 + g.stats.mutRate)) {
    const pool = UPGRADES.filter((x) => x.cat !== 'symptom' && !x.only && !g.upgrades.includes(x.id) && missingRequirements(g, x.id).length === 0 && x.id !== 'mutation');
    if (pool.length) {
      const up = pick(g, pool);
      g.upgrades.push(up.id);
      g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
      log(g, 'mutation', { u: up.id });
    }
  }

  if (g.tick % 3 === 0) {
    g.history.push({ t: g.tick, i: t.i, d: t.d, cure: g.cure.progress });
    if (g.history.length > 1200) g.history.splice(0, 200);
  }

  // --- fin de partida ---
  if (g.sandbox) return;
  const alive = t.s + t.i;
  const lvl = g.level ? levelById(g.level) : undefined;
  if (lvl && lvl.objective.kind !== 'extinction' && objectiveProgress(lvl.objective, t, tp) >= 1) finish(g, 'won', 'objective', W);
  else if (lvl?.limit && g.tick >= lvl.limit) finish(g, 'lost', 'time', W);
  else if (alive < KILL_THRESHOLD) finish(g, 'won', 'eradicated', W);
  else if (g.cure.progress >= 100) finish(g, 'lost', 'cure', W);
  else if (t.i < 0.05) finish(g, 'lost', 'extinct', W);
}

function finish(g: GameState, status: 'won' | 'lost', reason: GameState['reason'], W: World) {
  g.status = status;
  g.reason = reason;
  g.score = computeScore(g, W);
  log(g, status === 'won' ? (reason === 'objective' ? 'winObjective' : 'win') : reason === 'cure' ? 'loseCure' : 'loseExtinct');
}

export function computeScore(g: GameState, W: World): number {
  const tp = W.totalPop;
  const par = g.level ? (levelById(g.level)?.par ?? 900) : 900;
  return scoreOf({ won: g.status === 'won', difficulty: g.difficulty, chapter: g.level, days: g.tick, par, cure: g.cure.progress, genes: g.paid ?? 0, deadFrac: g.totals.d / tp, infFrac: (g.totals.i + g.totals.d) / tp });
}


// ---------------- Laboratorio (sesion de pruebas para validar las visuales) ----------------
export interface LabParams {
  infected?: number; // % del mundo infectado (0-100)
  dead?: number; // % del mundo muerto (0-100)
  cure?: number; // % de cura (0-100)
  detected?: number; // % de paises que detectaron la enfermedad
  measures?: number; // % de medidas sanitarias (0-100)
  airClosed?: number; // % de paises con aeropuertos cerrados
  seaClosed?: number; // % de paises con puertos cerrados
  landClosed?: number; // % de paises con fronteras cerradas
  points?: number; // ADN
  day?: number;
}

const hash01 = (i: number, salt: number) => { let h = (i + 1) * 2654435761 + salt * 40503; h = (h ^ (h >>> 13)) >>> 0; return (h % 10007) / 10007; };

/** Fija el estado del mundo a los parametros dados (sin cambiar los que no se pasen). */
export function labApply(g: GameState, W: World, p: LabParams): void {
  const cs = g.countries;
  if (p.infected !== undefined || p.dead !== undefined) {
    const fi = (p.infected ?? (g.totals.i / W.totalPop) * 100) / 100;
    const fd = (p.dead ?? (g.totals.d / W.totalPop) * 100) / 100;
    for (let a = 0; a < W.n; a++) {
      const pop = W.countries[a].pop;
      const j = 0.55 + 0.9 * hash01(a, 1); // cada pais con su propio ritmo, para ver variedad visual
      const d = Math.min(pop * 0.999, pop * fd * j);
      const i = Math.min(pop - d, pop * fi * j);
      cs[a].d = d; cs[a].i = Math.max(0, i); cs[a].s = Math.max(0, pop - d - i);
      if (fi > 0 || fd > 0) { if (cs[a].first < 0) cs[a].first = g.tick; } else cs[a].first = -1;
    }
    g.totals = computeTotals(g);
  }
  if (p.detected !== undefined) for (let a = 0; a < W.n; a++) cs[a].detected = hash01(a, 2) * 100 < p.detected;
  if (p.measures !== undefined) for (let a = 0; a < W.n; a++) cs[a].measures = Math.min(1, (p.measures / 100) * (0.6 + 0.8 * hash01(a, 3)));
  if (p.airClosed !== undefined) for (let a = 0; a < W.n; a++) { cs[a].airClosed = hash01(a, 4) * 100 < p.airClosed; cs[a].airUntil = g.tick + 999; }
  if (p.seaClosed !== undefined) for (let a = 0; a < W.n; a++) { cs[a].seaClosed = !W.countries[a].landlocked && hash01(a, 5) * 100 < p.seaClosed; cs[a].seaUntil = g.tick + 999; }
  if (p.landClosed !== undefined) for (let a = 0; a < W.n; a++) { cs[a].landClosed = W.countries[a].borders.length > 0 && hash01(a, 6) * 100 < p.landClosed; cs[a].landUntil = g.tick + 999; }
  if (p.cure !== undefined) { g.cure.progress = Math.max(0, Math.min(99.9, p.cure)); g.cure.started = p.cure > 0; if (p.cure > 0 && g.cure.startTick < 0) g.cure.startTick = g.tick; }
  if (p.points !== undefined) g.points = Math.max(0, Math.round(p.points));
  if (p.day !== undefined) g.tick = Math.max(0, Math.round(p.day));
  g.status = 'playing'; g.reason = '';
}

/** Compra todos los genes del tipo de plaga actual (ignora requisitos y bifurcaciones). */
export function labBuyAll(g: GameState): void {
  for (const u of UPGRADES) if (!u.only || u.only === g.pathogen) if (!g.upgrades.includes(u.id)) g.upgrades.push(u.id);
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
}
export function labClearGenes(g: GameState): void {
  g.upgrades = [...PATHOGENS[g.pathogen as PathogenType].free];
  g.stats = computeStats(g.upgrades, g.baseFx, g.pathogen);
  g.spent = {}; g.paid = 0;
}
/** Genera burbujas rojas y azules, aviones de la cura y una estructura para probar los efectos visuales. */
export function labSpawn(g: GameState, W: World, what: 'bubbles' | 'cure' | 'planes' | 'news'): void {
  const inf: number[] = [];
  for (let a = 0; a < W.n; a++) if (g.countries[a].i >= 1) inf.push(a);
  if (!inf.length) return;
  if (what === 'bubbles') for (let k = 0; k < 8; k++) g.bubbles.push({ id: g.nextId++, c: pick(g, inf), ox: (next(g) - 0.5) * 28, oy: (next(g) - 0.5) * 22, value: 1 + Math.floor(next(g) * 4), born: g.tick, ttl: 28 });
  if (what === 'cure') for (let k = 0; k < 5; k++) g.bubbles.push({ id: g.nextId++, c: pick(g, inf), ox: (next(g) - 0.5) * 28, oy: (next(g) - 0.5) * 22, value: 0, kind: 'cure', born: g.tick, ttl: 12 });
  if (what === 'planes') for (let k = 0; k < 6; k++) (g.cureFlights ??= []).push({ id: g.nextId++, from: Math.floor(next(g) * W.n), to: pick(g, inf), t: g.tick, arrive: g.tick + 6 });
  if (what === 'news') for (const k of ['firstDeath', 'inf10', 'cure50', 'dead1m', 'cureStart']) log(g, k);
}

export function gameDate(g: GameState): Date {
  return new Date(g.startDate + g.tick * 86400000);
}


/** El jugador elige una tarjeta del evento global pendiente: efecto temporal con trade-off (nunca ventaja pura). */
export function chooseCard(g: GameState, idx: number): boolean {
  if (!g.card) return false;
  const card = CARD_DECK[g.card.deck].cards[idx];
  if (!card) return false;
  validateCard(card);
  const mods: ActiveEvent['mods'] = {};
  for (const [k, v] of Object.entries(card.fx)) (mods as Record<string, number>)[k] = 1 + (v as number);
  (g.evs ??= []).push({ id: card.id, until: g.tick + 45, mods, kind: 'card' });
  log(g, 'wcard', { e: card.id });
  g.card = undefined;
  return true;
}

export const PULSE_RHO = 0.9;
export const PULSE_COST = 8;
export const PULSE_CD = 40;
/** Pulso temporal: Sobrecarga (+contagio, -sigilo) o Latencia (-letalidad, -deteccion); decae un 10 % por dia. */
export function castPulse(g: GameState, kind: 'surge' | 'latent'): string {
  if (g.status !== 'playing') return 'over';
  if (g.tick < (g.abil?.pulse ?? 0)) return 'cooldown';
  if (g.points < PULSE_COST) return 'noDna';
  g.points -= PULSE_COST;
  (g.abil ??= {}).pulse = g.tick + PULSE_CD;
  g.pulse = { kind, u: 1 };
  return '';
}

export const INTEL_COST = 5;
export const INTEL_DAYS = 30;
export const INTEL_CD = 50;
/** Con reconocimiento activo (o en el laboratorio) se ven los datos exactos de cura y medidas; sin el, solo aproximados. */
export const hasIntel = (g: GameState) => !!g.sandbox || g.tick < (g.intel ?? 0);
export function castIntel(g: GameState): string {
  if (g.status !== 'playing') return 'over';
  if (g.tick < (g.abil?.intel ?? 0)) return 'cooldown';
  if (g.points < INTEL_COST) return 'noDna';
  g.points -= INTEL_COST;
  (g.abil ??= {}).intel = g.tick + INTEL_CD;
  g.intel = g.tick + INTEL_DAYS;
  return '';
}
