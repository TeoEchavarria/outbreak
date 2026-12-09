// Validacion anti-bots del ranking (sin dependencias, probable en tests): nonce firmado, tiempo minimo, juego humano, tasa y topes.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const MIN_REAL_SECONDS = 45; // una partida real tarda mucho mas; un bot que envia al instante se rechaza
export const MIN_HUMAN_EVENTS = 5; // eventos de puntero/teclado de confianza (isTrusted) durante la partida
export const MIN_DAYS_WIN = 120;
export const MAX_SCORE_PER_RUN = 250000;
export const RATE = { windowMs: 10 * 60 * 1000, max: 6 };

const sign = (secret, n, ts) => createHmac('sha256', secret).update(`${n}.${ts}`).digest('hex');
export function issueNonce(secret, now = Date.now()) { const n = randomBytes(12).toString('hex'); return { n, ts: now, sig: sign(secret, n, now) }; }

/** Limite de tasa por clave (IP/jugador) en memoria. */
export function makeLimiter(rate = RATE) {
  const hits = new Map();
  return (key, now = Date.now()) => {
    const arr = (hits.get(key) ?? []).filter((t) => now - t < rate.windowMs);
    if (arr.length >= rate.max) { hits.set(key, arr); return false; }
    arr.push(now); hits.set(key, arr); return true;
  };
}

/** Devuelve null si la partida es valida o el motivo del rechazo. */
export function validateRun(r, { secret, now = Date.now(), used = new Set() }) {
  if (!r || typeof r !== 'object') return 'cuerpo';
  if (typeof r.id !== 'string' || r.id.length < 8 || r.id.length > 64) return 'id';
  if (typeof r.n !== 'string' || typeof r.sig !== 'string' || typeof r.ts !== 'number') return 'nonce';
  const expect = Buffer.from(sign(secret, r.n, r.ts)), got = Buffer.from(r.sig);
  if (expect.length !== got.length || !timingSafeEqual(expect, got)) return 'firma';
  if (used.has(r.n)) return 'repetido';
  if (now - r.ts < MIN_REAL_SECONDS * 1000) return 'demasiado-rapido';
  if (now - r.ts > 6 * 3600 * 1000) return 'caducado';
  if (!(Number(r.h) >= MIN_HUMAN_EVENTS)) return 'sin-humano';
  if (!(r.score >= 0 && r.score <= MAX_SCORE_PER_RUN)) return 'puntaje';
  if (r.won && !(Number(r.days) >= MIN_DAYS_WIN)) return 'dias';
  used.add(r.n);
  return null;
}

export const FEEDBACK_CATEGORIES = ['bug', 'idea', 'balance', 'otro'];
export const MIN_FEEDBACK_SECONDS = 3; // un humano tarda mas de 3 s en escribir; un bot que envia al instante se rechaza
/** Valida un comentario rapido: honeypot vacio, nonce firmado y con edad minima, longitudes y categoria. */
export function validateFeedback(f, { secret, now = Date.now() }) {
  if (!f || typeof f !== 'object') return 'cuerpo';
  if (f.website) return 'honeypot'; // campo trampa oculto: solo lo rellenan los bots
  if (typeof f.n !== 'string' || typeof f.sig !== 'string' || typeof f.ts !== 'number') return 'nonce';
  const expect = Buffer.from(sign(secret, f.n, f.ts)), got = Buffer.from(f.sig);
  if (expect.length !== got.length || !timingSafeEqual(expect, got)) return 'firma';
  if (now - f.ts < MIN_FEEDBACK_SECONDS * 1000) return 'demasiado-rapido';
  if (now - f.ts > 6 * 3600 * 1000) return 'caducado';
  if (!Number.isInteger(f.rating) || f.rating < 1 || f.rating > 5) return 'rating';
  if (!FEEDBACK_CATEGORIES.includes(f.category)) return 'categoria';
  if (typeof f.text !== 'string') return 'texto';
  const t = f.text.trim();
  if (t.length < 3 || t.length > 500) return 'texto';
  if (/https?:\/\//i.test(t) && (t.match(/https?:\/\//gi) ?? []).length > 2) return 'spam-enlaces';
  if (!(Number(f.h) >= 1)) return 'sin-humano';
  return null;
}

const SAFE_ID = /^[a-z0-9_]{1,24}$/;
const num = (x, lo, hi) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; };
const ids = (a, max) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && SAFE_ID.test(x)).slice(0, max) : []);
/** Lista blanca y topes de la telemetria de partida: solo numeros e ids conocidos, nunca texto libre. Devuelve null si no es valida. */
export function sanitizeTelemetry(t) {
  if (!t || typeof t !== 'object' || t.v !== 1) return null;
  const flags = {};
  if (t.flags && typeof t.flags === 'object') for (const k of Object.keys(t.flags).slice(0, 40)) if (SAFE_ID.test(k)) flags[k] = num(t.flags[k], 0, 1e6);
  const curve = Array.isArray(t.curve) ? t.curve.slice(0, 60).map((p) => (Array.isArray(p) ? [num(p[0], 0, 1e5), num(p[1], 0, 100), num(p[2], 0, 100), num(p[3], 0, 100)] : [0, 0, 0, 0])) : [];
  return {
    level: num(t.level, 0, 1e5), mode: String(t.mode ?? '').slice(0, 24), diff: ['casual', 'normal', 'brutal'].includes(t.diff) ? t.diff : 'normal', start: String(t.start ?? '').slice(0, 8),
    won: !!t.won, reason: String(t.reason ?? '').slice(0, 16), days: num(t.days, 0, 1e5), score: num(t.score, 0, 250000), stars: num(t.stars, 0, 3), cure: num(t.cure, 0, 100), aware: num(t.aware, 0, 10),
    infPct: num(t.infPct, 0, 100), deadPct: num(t.deadPct, 0, 100), infCountries: num(t.infCountries, 0, 300),
    genes: ids(t.genes, 80), mutated: ids(t.mutated, 40), involutions: num(t.involutions, 0, 100), dnaLeft: num(t.dnaLeft, 0, 1e5), dnaPassive: num(t.dnaPassive, 0, 1e5),
    flags, curve, lang: t.lang === 'en' ? 'en' : 'es',
  };
}
