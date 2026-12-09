// Campana infinita: cada nivel k>=1 se genera a partir de una ventana de "amenazas" activas y un Z_k creciente,
// y cada nivel estrecha el espacio de builds viables (mas cura, mas vigilancia, menos ADN...).
import { STANDARD_TYPES, type Level, type Objective } from './levels';

export const FIRST_INFINITE_ID = 9;
export const THREATS = ['cureFast', 'watchful', 'strict', 'poor', 'lethalLimit', 'isolated'] as const;
export type Threat = (typeof THREATS)[number];
const THREAT_NAME: Record<Threat, { es: string; en: string }> = {
  cureFast: { es: 'Cura veloz', en: 'Fast cure' }, watchful: { es: 'Vigilancia', en: 'Surveillance' }, strict: { es: 'Medidas estrictas', en: 'Strict measures' },
  poor: { es: 'ADN escaso', en: 'Scarce DNA' }, lethalLimit: { es: 'Alarma por muertes', en: 'Death alarm' }, isolated: { es: 'Fronteras duras', en: 'Hard borders' },
};

/** Dificultad Z_k = Z0 + aZ (k-1) + bZ (k-1)^1.25. */
export const difficultyZ = (k: number) => 1 + 0.35 * (k - 1) + 0.08 * Math.pow(k - 1, 1.25);

/** Ventana deslizante de amenazas activas: 3 al inicio, 4 desde k=4; rota un paso por nivel. */
export function activeThreats(k: number): Threat[] {
  const size = Math.min(4, 3 + Math.floor(k / 4));
  const start = (k - 1) % THREATS.length;
  return Array.from({ length: size }, (_, i) => THREATS[(start + i) % THREATS.length]);
}

/** Aproximacion del numero de builds ganadoras restantes: |Omega_k| ~ |Omega_0| exp(-lambda (k-1)). */
export const estimatedWinningBuilds = (k: number, omega0 = 64, lambda = 0.28) => Math.max(1, Math.round(omega0 * Math.exp(-lambda * (k - 1))));

export function generateProgressiveLevel(id: number): Level {
  const k = id - FIRST_INFINITE_ID + 1;
  const z = difficultyZ(k), th = activeThreats(k);
  const has = (t: Threat) => th.includes(t);
  const type = STANDARD_TYPES[(k - 1) % STANDARD_TYPES.length];
  const kinds: Objective[] = [
    { kind: 'infectedPct', pct: Math.min(99, 80 + Math.round(2 * k)) },
    { kind: 'deadPct', pct: Math.min(85, 25 + 4 * k) },
    { kind: 'countries', n: Math.min(190, 120 + 6 * k) },
    { kind: 'extinction' },
  ];
  const objective = kinds[(k - 1) % kinds.length];
  const mods = {
    cure: +(1 + 0.14 * (k - 1) * (has('cureFast') ? 1.4 : 0.7)).toFixed(2),
    detect: +(1 + 0.06 * (k - 1) * (has('watchful') ? 1.5 : 0.5)).toFixed(2),
    measures: +(1 + 0.05 * (k - 1) * (has('strict') ? 1.5 : 0.5)).toFixed(2),
    lmin: +(0.012 + 0.002 * k).toFixed(3),
    dna: +Math.max(0.55, 1 - 0.045 * (k - 1) * (has('poor') ? 1.4 : 0.6)).toFixed(2),
  };
  const names = th.map((t) => THREAT_NAME[t]);
  return {
    id, type, difficulty: z < 3 ? 'normal' : 'brutal', start: null, par: Math.round(900 + 40 * k), objective, mods,
    name: { es: `Variante ${k}`, en: `Variant ${k}` },
    desc: { es: 'Amenazas: ' + names.map((n) => n.es).join(' · '), en: 'Threats: ' + names.map((n) => n.en).join(' · ') },
    tip: { es: `Cada nivel cierra más caminos: quedan ~${estimatedWinningBuilds(k)} builds ganadoras. Lee las amenazas.`, en: `Every level closes more paths: ~${estimatedWinningBuilds(k)} winning builds left. Read the threats.` },
  };
}
