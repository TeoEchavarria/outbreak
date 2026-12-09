import { useStore } from '../store';
import { useTr } from '../useTr';
import GlobeView from './GlobeView';
import MapView, { type MapProps } from './MapView';

/** Elige entre el mapa plano y el globo segun la preferencia del jugador. */
export default function MapStage(props: MapProps) {
  const vm = useStore((s) => s.viewMode);
  return vm === 'globe' ? <GlobeView {...props} /> : <MapView {...props} />;
}

export function ViewToggle({ className = '' }: { className?: string }) {
  const { tr } = useTr();
  const vm = useStore((s) => s.viewMode);
  const set = useStore((s) => s.setViewMode);
  return (
    <button className={className} onClick={() => set(vm === 'globe' ? 'flat' : 'globe')} title={tr('view.toggle')}>
      {vm === 'globe' ? '🗺 ' + tr('view.flat') : '🌐 ' + tr('view.globe')}
    </button>
  );
}
