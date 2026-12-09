import { WEALTH_RGB, css } from '../game/colors';
import { CLIMATE_RGB, type ClimateKind } from '../game/traits';
import { useStore } from '../store';
import { useTr } from '../useTr';

const CLIMATES: ClimateKind[] = ['humid', 'temperate', 'arid', 'cold'];

/** Leyenda sutil: explica por que el mapa tiene esos colores. */
export default function Legend() {
  const { tr } = useTr();
  const layer = useStore((s) => s.layer);
  const rows: { color: string; label: string; tip: string }[] =
    layer === 'wealth'
      ? (['rich', 'mid', 'poor'] as const).map((k) => ({ color: css(WEALTH_RGB[k]), label: tr('legend.' + k), tip: tr('legend.tip.' + k) }))
      : layer === 'response'
        ? [{ color: 'rgb(70,150,255)', label: tr('legend.response'), tip: tr('legend.note.response') }, { color: 'rgb(90,100,110)', label: tr('legend.noresponse'), tip: '' }]
        : CLIMATES.map((k) => ({ color: css(CLIMATE_RGB[k]), label: tr('legend.' + k), tip: tr('legend.tip.' + k) }));
  return (
    <div className="legend" aria-label={tr('legend.title')}>
      <div className="lg-title">{layer === 'wealth' ? tr('legend.wealth') : layer === 'response' ? tr('hud.layer.response') : tr('legend.climate')}</div>
      {rows.map((r) => (
        <div key={r.label} className="lg-row" title={r.tip}><i style={{ background: r.color }} />{r.label}</div>
      ))}
      {layer === 'infection' && <div className="lg-row"><i className="inf" />{tr('legend.infected')}</div>}
      <div className="lg-note">{tr('legend.note.' + layer)}</div>
    </div>
  );
}
