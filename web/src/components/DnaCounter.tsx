import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../game/types';
import { useTr } from '../useTr';

interface Float { id: number; n: number; kind: 'passive' | 'bonus' | 'bubble' }

/** Contador de ADN con el ritmo pasivo, el progreso al siguiente punto y numeros flotantes por cada ingreso. */
export default function DnaCounter({ g }: { g: GameState }) {
  const { tr } = useTr();
  const [floats, setFloats] = useState<Float[]>([]);
  const prev = useRef({ points: g.points, passive: g.dnaPassive ?? 0, bonusTick: g.dnaLast?.tick ?? -1, id: 1 });
  useEffect(() => {
    const p = prev.current;
    const dPoints = g.points - p.points;
    const dPass = (g.dnaPassive ?? 0) - p.passive;
    const bonus = g.dnaLast && g.dnaLast.tick !== p.bonusTick ? g.dnaLast.n : 0;
    const dBubble = dPoints - dPass - bonus;
    const add: Float[] = [];
    if (dPass > 0) add.push({ id: p.id++, n: dPass, kind: 'passive' });
    if (bonus > 0) add.push({ id: p.id++, n: bonus, kind: 'bonus' });
    if (dBubble > 0) add.push({ id: p.id++, n: dBubble, kind: 'bubble' });
    p.points = g.points; p.passive = g.dnaPassive ?? 0; p.bonusTick = g.dnaLast?.tick ?? p.bonusTick;
    if (add.length) {
      setFloats((f) => [...f, ...add].slice(-6));
      const ids = add.map((x) => x.id);
      const t = setTimeout(() => setFloats((f) => f.filter((x) => !ids.includes(x.id))), 1600);
      return () => clearTimeout(t);
    }
  }, [g.points, g.dnaPassive, g.dnaLast]);
  const rate = g.dnaRate ?? 0;
  const acc = Math.min(1, g.dnaAcc ?? 0);
  return (
    <div className="cyanbox stat dnabox" title={tr('hud.dnaTip')}>
      <div className="floats" aria-hidden>
        {floats.map((f) => <span key={f.id} className={`flt ${f.kind}`}>+{f.n} 🧬</span>)}
      </div>
      <span>🧬 {tr('hud.dna')} <small className="dna-rate" key={rate.toFixed(2)}>+{rate.toFixed(2)}/{tr('hud.perDay')}</small></span>
      <b>{g.points}</b>
      <div className="dna-bar"><i style={{ width: acc * 100 + '%' }} /></div>
    </div>
  );
}
