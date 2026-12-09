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
