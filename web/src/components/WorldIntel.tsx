import { useMemo, useRef } from 'react';
import { worldSummary, type Group } from '../game/intel';
import { useStore } from '../store';
import { useTr } from '../useTr';
import type { GameState } from '../game/types';

const META: [Group, string, string, string, string][] = [
  ['clean', '#e8f4ff', 'Sin infectar', 'Uninfected', '○'],
  ['active', '#ff5470', 'Activos', 'Active', '●'],
  ['collapsed', '#9a8a92', 'Colapsados', 'Collapsed', '☠'],
];

/** Inteligencia del mundo: tres contadores; clic = salta al pais mayor del grupo (rotando). Se recalcula 1 vez por dia. */
export default function WorldIntel({ g }: { g: GameState }) {
  const { lang } = useTr();
  const select = useStore((s) => s.select);
  const cursor = useRef<Record<string, number>>({});
  const sum = useMemo(() => worldSummary(g), [g.tick]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="intel" onClick={(e) => e.stopPropagation()}>
      {META.map(([k, col, es, en, ic]) => (
        <button key={k} style={{ color: col }} title={(lang === 'es' ? es : en) + ': ' + (lang === 'es' ? 'clic para ver el siguiente' : 'click for the next one')}
          disabled={!sum[k].length}
          onClick={() => { const n = cursor.current[k] = ((cursor.current[k] ?? -1) + 1) % sum[k].length; select(sum[k][n]); }}>
          <b>{ic}</b> {sum[k].length} <small>{lang === 'es' ? es : en}</small>
        </button>
      ))}
    </div>
  );
}
