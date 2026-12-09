// Constantes y formulas de la economia/ritmo (ver plan: techo de ADN, curva de ritmo, coste escalonado).
export const C_MAX = 70; // techo de ADN acumulable: ahorrar tiene coste de oportunidad
export const R_MAX = 0.7; // maximo ADN pasivo por dia
export const K_INCOME = 0.08;
export const FAMILY_R = 1.34; // crecimiento del coste por gen ya comprado en la misma familia
export const GLOBAL_SURCHARGE = 0.35;

export const I_BASE = 0.35;
export const I_PEAK = 1.0;
export const I_MU = 0.5;
export const I_SIGMA = 0.17;

/** Intensidad de ritmo/eventos segun el avance normalizado x en [0,1]: pico en el medio juego. */
export function intensity(x: number): number {
  const d = x - I_MU;
  return I_BASE + I_PEAK * Math.exp(-(d * d) / (2 * I_SIGMA * I_SIGMA));
}

/** Avance normalizado: mitad tiempo respecto al par, mitad max(infeccion, cura). */
export function progressX(tick: number, par: number, infFrac: number, cure: number): number {
  const x = 0.5 * (tick / Math.max(60, par)) + 0.5 * Math.max(infFrac, cure / 100);
  return Math.max(0, Math.min(1, x));
}

/** Ingreso pasivo acotado: min(Rmax, k*A*(1-P/Cmax)). */
export function incomeCapped(activity: number, balance: number): number {
  return Math.min(R_MAX, K_INCOME * activity * Math.max(0, 1 - balance / C_MAX));
}

/** Coste del enesimo gen de una familia: C0 * r^(n-1) (n = genes ya comprados + 1) + recargo global. */
export function stepCost(base: number, ownedInFamily: number, paid: number): number {
  return Math.round(base * Math.pow(FAMILY_R, ownedInFamily) + paid * GLOBAL_SURCHARGE);
}

// Presion terminal: con la cura avanzada y el mundo cubierto, poca letalidad acelera la investigacion.
export const LMIN_DEFAULT = 0.02;
export const LMIN_CURE_FROM = 0.6;
export const LMIN_INF_FROM = 0.5;
export const LMIN_PUSH = 0.6;
/** Multiplicador de la tasa de cura por deficit de letalidad (1 = sin efecto). */
export function terminalPressure(cure01: number, inf01: number, lethality: number, lmin: number): number {
  if (cure01 < LMIN_CURE_FROM || inf01 < LMIN_INF_FROM) return 1;
  const d = Math.max(0, 1 - lethality / Math.max(1e-6, lmin));
  return 1 + LMIN_PUSH * d;
}

// Decaimiento de saltos por foco: p = p_base * exp(-gamma * n), con recuperacion lenta (evita expansion exponencial).
export const GAMMA = { air: 0.08, sea: 0.07, land: 0.04 } as const;
export const JUMP_RECOVERY = 0.995;
export const jumpFactor = (kind: keyof typeof GAMMA, n: number) => Math.exp(-GAMMA[kind] * n);
