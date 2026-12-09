// "Que me falta": lectura rapida del estado para decidir que comprar (contagio / resistencia / severidad / sigilo).
import type { GameState } from './types';
import { hasIntel } from './engine';
import { WORLD as W } from './world';

export interface Hint { id: string; es: string; en: string; sev: 1 | 2 | 3 }

/** Paises aun sin infectar bloqueados por el clima segun tu resistencia actual. */
export function climateBlocked(g: GameState): { heat: number; cold: number; arid: number } {
  const v = g.stats, out = { heat: 0, cold: 0, arid: 0 };
  for (let a = 0; a < W.n; a++) {
    const c = g.countries[a];
    if (c.i >= 0.5 || c.d >= 0.5 || W.climate[a] <= 0) continue;
    const k = W.kind[a];
    const res = k === 1 ? v.heatRes : k === 2 ? v.coldRes : k === 3 ? v.aridRes + v.heatRes * 0.5 : 0;
    if (W.climate[a] - res > 0.25) { if (k === 1) out.heat++; else if (k === 2) out.cold++; else if (k === 3) out.arid++; }
  }
  return out;
}

export function diagnose(g: GameState): Hint[] {
  const t = g.totals, tp = W.totalPop, inf = (t.i + t.d) / tp, cure = g.cure.progress / 100;
  const v = g.stats, hints: Hint[] = [];
  const cb = climateBlocked(g);
  if (cb.cold >= 3) hints.push({ id: 'cold', sev: 2, es: `Sin resistencia al frío: ${cb.cold} países sin infectar siguen bloqueados.`, en: `No cold resistance: ${cb.cold} clean countries stay blocked.` });
  if (cb.heat >= 3) hints.push({ id: 'heat', sev: 2, es: `Sin resistencia al calor: ${cb.heat} países sin infectar siguen bloqueados.`, en: `No heat resistance: ${cb.heat} clean countries stay blocked.` });
  if (cb.arid >= 3) hints.push({ id: 'arid', sev: 1, es: `Zonas áridas bloquean ${cb.arid} países: busca resistencia a la aridez.`, en: `Arid zones block ${cb.arid} countries: get aridity resistance.` });
  if (g.cure.started && !hasIntel(g)) hints.push({ id: 'blind', sev: 2, es: 'Vas a ciegas con la cura y las medidas: usa Reconocimiento para ver datos exactos.', en: 'You are blind on cure and measures: use Recon for exact data.' });
  if (g.cure.started && hasIntel(g) && cure > inf + 0.1) hints.push({ id: 'cure', sev: 3, es: 'La cura va por delante de tu contagio: más transmisión o frena la investigación.', en: 'The cure is ahead of your spread: more transmission or slow the research.' });
  if (inf > 0.5 && v.lethality < 0.02) hints.push({ id: 'lethal', sev: 3, es: 'Más de la mitad infectada pero casi sin letalidad: te faltará presión final.', en: 'Over half infected but almost no lethality: you will lack final pressure.' });
  if (inf < 0.25 && v.lethality > 0.03) hints.push({ id: 'early', sev: 2, es: 'Letalidad alta demasiado pronto: matas las cadenas de contagio y alertas al mundo.', en: 'Lethality too high too early: you kill your own chains and alert the world.' });
  if (t.detectedCountries > 20 && v.stealth < 0.2 && v.evade < 0.2) hints.push({ id: 'stealth', sev: 1, es: 'Muchos países te detectan: sigilo o evasión reducirían las medidas.', en: 'Many countries detect you: stealth or evasion would reduce measures.' });
  if (g.cure.progress >= 60 && inf >= 0.5 && v.lethality < 0.02) hints.push({ id: 'lmin', sev: 3, es: 'Presión terminal baja: con la cura avanzada y poca letalidad, los gobiernos aceleran la investigación.', en: 'Low terminal pressure: with the cure advanced and little lethality, governments speed up research.' });
  if (g.points >= 60) hints.push({ id: 'save', sev: 1, es: 'Acumulas ADN sin gastar: el techo hace que pierdas ingresos.', en: 'You are hoarding DNA: the cap makes you lose income.' });
  return hints.sort((a, b) => b.sev - a.sev).slice(0, 4);
}
