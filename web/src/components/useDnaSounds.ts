import { useEffect, useRef } from 'react';
import * as audio from '../game/audio';
import type { GameState } from '../game/types';

/** Suena cada ingreso de ADN (pasivo, logro o burbuja); siempre montado, aunque el contador este oculto. */
export function useDnaSounds(g: GameState) {
  const prev = useRef({ points: g.points, passive: g.dnaPassive ?? 0, bonusTick: g.dnaLast?.tick ?? -1 });
  useEffect(() => {
    const p = prev.current;
    const dPoints = g.points - p.points;
    const dPass = (g.dnaPassive ?? 0) - p.passive;
    const bonus = g.dnaLast && g.dnaLast.tick !== p.bonusTick ? g.dnaLast.n : 0;
    const dBubble = dPoints - dPass - bonus;
    if (dPass > 0) audio.sfx('passive', dPass);
    if (bonus > 0) audio.sfx('bonus', bonus);
    if (dBubble > 0) audio.sfx('bubble', dBubble);
    p.points = g.points; p.passive = g.dnaPassive ?? 0; p.bonusTick = g.dnaLast?.tick ?? p.bonusTick;
  }, [g.points, g.dnaPassive, g.dnaLast]);
}
