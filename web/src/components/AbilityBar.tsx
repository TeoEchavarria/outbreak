import { useEffect } from 'react';
import { abilitiesFor } from '../game/abilities';
import { useStore } from '../store';
import { useTr } from '../useTr';

/** Habilidades activas de los tipos especiales: se arman y luego se elige el pais objetivo en el mapa. */
export default function AbilityBar() {
  const { tr, lang } = useTr();
  const g = useStore((s) => s.game)!;
  const armed = useStore((s) => s.armed);
  const arm = useStore((s) => s.arm);
  const toast = useStore((s) => s.toast);
  const list = abilitiesFor(g.pathogen).filter((a) => g.upgrades.includes(a.needs));
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => useStore.setState({ toast: null }), 2600);
    return () => clearTimeout(id);
  }, [toast]);
  if (!list.length && !toast) return null;
  const armedDef = list.find((a) => a.id === armed);
  return (
    <>
      {armedDef && <div className="cyanbox armed-hint">🎯 {armedDef.name[lang]}: {tr('abil.pick')}</div>}
      {toast && <div className="cyanbox abil-toast">⚠ {tr('abil.err.' + toast.k)}</div>}
      <div className="abilbar">
        {list.map((a) => {
          const left = Math.max(0, (g.abil?.[a.id] ?? 0) - g.tick);
          const cant = left > 0 || g.points < a.dna;
          return (
            <button key={a.id} className={`abil ${armed === a.id ? 'on' : ''} ${cant ? 'cant' : ''}`} title={a.desc[lang]}
              onClick={() => arm(armed === a.id ? null : a.id)}>
              <span className="ai">{a.icon}</span>
              <span className="an">{a.name[lang]}</span>
              <span className="ac">{left > 0 ? `⏳ ${left}${tr('abil.d')}` : a.dna > 0 ? `🧬 ${a.dna}` : tr('abil.free')}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
