// Reglas de los modos especiales: ADN inicial P0, habilidades separadas A_m = H_m U B_comp,m y pesos de sintomas/transmision.
export const K_HERENCIA = 2; // maximo de rasgos compartidos por modo

/** ADN inicial por tipo de plaga (kit basico comparable). Los estandar empiezan con 8. */
export const P0: Record<string, number> = { virus: 8, bacteria: 8, fungus: 8, parasite: 8, neural: 6, necro: 10, simian: 14, shadow: 14, xeno: 14 };
export const p0Of = (type: string) => P0[type] ?? 8;

/** Rasgos compartibles: cada rasgo es una linea de mejora de la pestana Habilidades (varios niveles). */
export const TRAITS: Record<string, string[]> = {
  heat: ['heat1', 'heat2'], cold: ['cold1', 'cold2'], arid: ['arid1', 'arid2'],
  drug: ['drug1', 'drug2', 'drug3'], genetic: ['genetic1', 'genetic2', 'genetic3'], stealth: ['stealth1', 'stealth2'],
};
/** B_comp,m: rasgos heredados por modo (|B| <= K_HERENCIA rasgos). */
export const INHERIT_TRAITS: Record<string, string[]> = {
  neural: ['stealth', 'genetic'],
  necro: ['heat', 'drug'],
  simian: ['cold', 'drug'],
  shadow: ['stealth', 'genetic'],
  xeno: ['heat', 'cold'],
};
/** Genes generales concretos heredados por cada modo (union de los niveles de sus rasgos). */
export const INHERIT: Record<string, string[]> = Object.fromEntries(Object.entries(INHERIT_TRAITS).map(([m, ts]) => [m, ts.flatMap((t) => TRAITS[t])]));
/** En un modo especial, un gen general de habilidades solo es comprable si pertenece a B_comp,m. */
export function inheritAllowed(mode: string, id: string, isGeneralAbility: boolean): boolean {
  if (!INHERIT[mode] || !isGeneralAbility) return true;
  return INHERIT[mode].includes(id);
}

export interface Weights { default?: number; [keyOrFamily: string]: number | undefined }
export interface ModeWeights { tau: Weights; mu: Weights; psi: Weights }
/** omega_tau / omega_mu: peso de cada sintoma en transmision y letalidad (por id o familia); psi: peso de cada via de transmision. */
export const MODE_WEIGHTS: Record<string, ModeWeights> = {
  neural: { tau: { default: 0.85 }, mu: { default: 0.8 }, psi: { air: 1.25, land: 0.8 } },
  necro: { tau: { default: 0.9 }, mu: { default: 0.9, s_neuro: 1.3, s_cardio: 1.3 }, psi: { land: 1.5, water: 0.6, air: 0.7 } },
  simian: { tau: { default: 1, s_resp: 1.2 }, mu: { default: 1 }, psi: { vector: 1.3, animal: 1.4, air: 0.7, land: 1.2 } },
  shadow: { tau: { default: 1 }, mu: { default: 0.75, hemorrhage: 1.4, anemia: 1.4 }, psi: { air: 1.3, water: 0.5 } },
  xeno: { tau: { default: 0.6 }, mu: { default: 0.6 }, psi: { default: 0.85 } },
};
export const weightOf = (w: Weights | undefined, id: string, family: string): number => w?.[id] ?? w?.[family] ?? w?.default ?? 1;

/** Subconjuntos del kit basico (genes raiz del modo) que caben en P0: sum coste <= P0. */
export function affordableKits(roots: { id: string; cost: number }[], p0: number): string[][] {
  const out: string[][] = [];
  const n = roots.length;
  for (let m = 1; m < 1 << n; m++) {
    let c = 0; const ids: string[] = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) { c += roots[i].cost; ids.push(roots[i].id); }
    if (c <= p0) out.push(ids);
  }
  return out;
}
