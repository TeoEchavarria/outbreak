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
export const GAMMA = { air: 0.10, sea: 0.08, land: 0.05 } as const;
// Exportacion sigmoide por medio: lambda = lmax * gate(theta; k, th0) * exp(-gamma*n) * (1-B). th0 = umbral de saturacion local.
export const SPREAD = {
  land: { lmax: 2.2, k: 14, th0: 0.15 },
  sea: { lmax: 1, k: 12, th0: 0.3 },
  air: { lmax: 1, k: 12, th0: 0.45 },
} as const;
const lg = (x: number) => 1 / (1 + Math.exp(-x));
/** Compuerta sigmoide normalizada: 0 en theta=0 y 1 en theta=1 (inicio lento, ventana de expansion, techo acotado). */
export function spreadGate(kind: keyof typeof SPREAD, theta: number): number {
  const { k, th0 } = SPREAD[kind];
  const lo = lg(-k * th0), hi = lg(k * (1 - th0));
  return Math.max(0, (lg(k * (theta - th0)) - lo) / (hi - lo));
}
export const JUMP_RECOVERY = 0.995;
export const jumpFactor = (kind: keyof typeof GAMMA, n: number) => Math.exp(-GAMMA[kind] * n);

// ---- ADN acumulado en S (sigmoide): P(t) = P0 + (C - P0) / (1 + e^{-k (t - t0)}) ----
export const DNA_K = 0.012; // pendiente por dia: la transicion dura ~4/k = 330 dias
export const DNA_PASSIVE_TOTAL = 280; // ADN pasivo total (meseta C) de una partida normal; el resto llega por burbujas
export const DNA_T0_FRAC = 0.5; // el punto de inflexion cae a mitad de la partida esperada
export const sigmoid = (t: number, t0: number, k = DNA_K) => 1 / (1 + Math.exp(-k * (t - t0)));
/** Presupuesto acumulado P(t). */
export const dnaBudget = (t: number, p0: number, t0: number, c = DNA_PASSIVE_TOTAL, k = DNA_K) => p0 + (c - p0) * sigmoid(t, t0, k);
/** Ingreso por dia dP/dt = (C - P0) k s (1 - s): campana con maximo en t0 y casi 0 en la meseta. */
export const dnaFlow = (t: number, p0: number, t0: number, c = DNA_PASSIVE_TOTAL, k = DNA_K) => { const s = sigmoid(t, t0, k); return (c - p0) * k * s * (1 - s); };
/** Forma normalizada 4 s (1 - s) en [0,1]: 1 en el punto de inflexion. Escala spawn de burbujas y colonias. */
export const dnaShape = (t: number, t0: number, k = DNA_K) => { const s = sigmoid(t, t0, k); return 4 * s * (1 - s); };
export const DNA_PAR_DEFAULT = 1000;
export const dnaT0 = (par = DNA_PAR_DEFAULT) => DNA_T0_FRAC * Math.max(DNA_PAR_DEFAULT, par);

// ---- Mutacion espontanea de sintomas ----
export const MUT_WINDOW = 10; // una tirada cada N dias
export const P_MUT_BASE = 0.045;
export const KAPPA_MUT = 1.2;
export const MUT_FIRST_DAY = 45;
export const MUT_COOLDOWN = 60;
/** p_mut = p_base (1 + kappa M_gen) (1 - activos/total); mGen = genes de hipermutacion (0, 1 o 2). */
export const mutProbability = (mGen: number, active: number, total: number) => P_MUT_BASE * (1 + KAPPA_MUT * mGen) * Math.max(0, 1 - active / Math.max(1, total));
/** Coste de involucionar un sintoma mutado: 3 * 1.5^n (n = involuciones previas). */
export const involveCost = (n: number) => Math.ceil(3 * Math.pow(1.5, n));
