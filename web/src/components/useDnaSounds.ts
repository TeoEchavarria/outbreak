import { useEffect, useRef } from 'react';
import * as audio from '../game/audio';
import type { GameState } from '../game/types';
import { WORLD as W } from '../game/world';

/** Suena cada ingreso de ADN (pasivo, logro o burbuja); siempre montado, aunque el contador este oculto. */
export function useDnaSounds(g: GameState) {
  const maxId = useRef(g.nextId);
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
  // burbujas nuevas: sonido propio al aparecer
  useEffect(() => {
    const fresh = g.bubbles.some((b) => b.id >= maxId.current && !b.auto);
    maxId.current = g.nextId;
    if (fresh) audio.sfx('spawn');
  }, [g.bubbles, g.nextId]);
  // musica: la tension sube con la cura, la infeccion y el avance de la partida
  useEffect(() => {
    const inf = (g.totals.i + g.totals.d) / W.totalPop;
    audio.setTension(Math.min(1, 0.55 * (g.cure.progress / 100) + 0.35 * inf + 0.25 * Math.min(1, g.tick / 900)));
  }, [g.tick, g.cure.progress, g.totals.i, g.totals.d]);
}
