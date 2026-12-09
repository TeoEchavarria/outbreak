export const MIN_REAL_SECONDS: number;
export const MIN_HUMAN_EVENTS: number;
export const MIN_DAYS_WIN: number;
export const MAX_SCORE_PER_RUN: number;
export const RATE: { windowMs: number; max: number };
export function issueNonce(secret: string, now?: number): { n: string; ts: number; sig: string };
export function makeLimiter(rate?: { windowMs: number; max: number }): (key: string, now?: number) => boolean;
export function validateRun(r: unknown, ctx: { secret: string; now?: number; used?: Set<string> }): string | null;
