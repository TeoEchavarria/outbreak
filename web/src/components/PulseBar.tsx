import { INTEL_COST, hasIntel, PULSE_COST } from '../game/engine';
import type { GameState } from '../game/types';
import { useStore } from '../store';
import { useTr } from '../useTr';

/** Dos pulsos temporales con decaimiento: sacrificas un eje para impulsar otro durante unos dias. */
export default function PulseBar({ g }: { g: GameState }) {
  const { lang } = useTr();
  const pulse = useStore((s) => s.pulse);
  const intel = useStore((s) => s.intel);
  const icd = Math.max(0, (g.abil?.intel ?? 0) - g.tick);
  const es = lang === 'es';
  const cd = Math.max(0, (g.abil?.pulse ?? 0) - g.tick);
  const dis = cd > 0 || g.points < PULSE_COST;
  const act = g.pulse ? Math.round(g.pulse.u * 100) : 0;
  return (
    <div className="pulsebar" onClick={(e) => e.stopPropagation()}>
      <button disabled={dis} onClick={() => pulse('surge')} title={es ? 'Sobrecarga: más contagio, pero más detección, unos días' : 'Surge: more spread but more detection, for a few days'}>⚡<span className="lbl"> {es ? 'Sobrecarga' : 'Surge'}</span> <small>{PULSE_COST}🧬</small></button>
      <button disabled={dis} onClick={() => pulse('latent')} title={es ? 'Latencia: menos letalidad y menos detección, unos días' : 'Latency: less lethality and detection, for a few days'}>🌙<span className="lbl"> {es ? 'Latencia' : 'Latency'}</span> <small>{PULSE_COST}🧬</small></button>
      <button disabled={icd > 0 || g.points < INTEL_COST} onClick={() => intel()} title={es ? 'Reconocimiento: 30 días de datos exactos de cura (ETA) y medidas por país' : 'Recon: 30 days of exact cure (ETA) and per-country measures'}>🔍<span className="lbl"> {es ? 'Reconocimiento' : 'Recon'}</span> <small>{INTEL_COST}🧬</small></button>
      {hasIntel(g) && <div className="pb-info">🔍 {Math.max(0, (g.intel ?? 0) - g.tick)}d</div>}
      {(cd > 0 || act > 0) && <div className="pb-info">{act > 0 ? `${g.pulse!.kind === 'surge' ? '⚡' : '🌙'} ${act}%` : ''} {cd > 0 ? `⏳ ${cd}d` : ''}</div>}
    </div>
  );
}
