import { describe, expect, it } from 'vitest';
import { issueNonce, makeLimiter, MIN_REAL_SECONDS, validateRun } from '../server/validate.mjs';
import vercelRaw from '../vercel.json?raw';
import robotsRaw from '../public/robots.txt?raw';

const secret = 'test-secret-123';
const mk = (over: Record<string, unknown> = {}, now = Date.now()) => {
  const nn = issueNonce(secret, now - (MIN_REAL_SECONDS + 5) * 1000);
  return { id: 'player-0001', ...nn, h: 20, score: 9000, won: true, days: 900, ...over };
};
describe('anti-bots del ranking', () => {
  it('acepta una partida humana valida y rechaza repetirla', () => {
    const used = new Set<string>(); const r = mk();
    expect(validateRun(r, { secret, used })).toBeNull();
    expect(validateRun(r, { secret, used })).toBe('repetido');
  });
  it('rechaza firma falsa, envio instantaneo, sin eventos humanos, puntaje y dias imposibles', () => {
    expect(validateRun(mk({ sig: 'x'.repeat(64) }), { secret })).toBe('firma');
    const fast = issueNonce(secret, Date.now() - 2000);
    expect(validateRun({ id: 'player-0001', ...fast, h: 20, score: 1, won: false, days: 5 }, { secret })).toBe('demasiado-rapido');
    expect(validateRun(mk({ h: 0 }), { secret })).toBe('sin-humano');
    expect(validateRun(mk({ score: 9e9 }), { secret })).toBe('puntaje');
    expect(validateRun(mk({ days: 10 }), { secret })).toBe('dias');
    expect(validateRun(null, { secret })).toBe('cuerpo');
  });
  it('limita la tasa por clave', () => {
    const ok = makeLimiter({ windowMs: 1000, max: 3 });
    expect([1, 2, 3, 4].map(() => ok('ip', 100))).toEqual([true, true, true, false]);
    expect(ok('ip', 5000)).toBe(true);
  });
  it('vercel.json y robots.txt existen y son validos', () => {
    const v = JSON.parse(vercelRaw);
    expect(v.framework).toBe('vite');
    expect(JSON.stringify(v.headers)).toContain('Content-Security-Policy');
    expect(robotsRaw).toContain('GPTBot');
  });
});
