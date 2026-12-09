import { useEffect } from 'react';
import { fmt } from '../i18n';
import { AIR_HUBS } from '../game/traffic';
import { WORLD as W } from '../game/world';
import { useTr } from '../useTr';
import { TraitChips } from './TraitChips';
import Fit from './Fit';

export default function ConfirmStart({ id, onGo, onCancel }: { id: string; onGo: () => void; onCancel: () => void }) {
  const { tr, lang } = useTr();
  const idx = W.index.get(id)!;
  const c = W.countries[idx];
  const name = lang === 'es' ? c.es : c.name;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter') onGo(); else if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onGo, onCancel]);
  const nbs = W.landNb[idx].map((i) => W.countries[i]).slice(0, 6);
  return (
    <div className="modal confirm" onClick={onCancel}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <Fit maxVh={80}>
        <div className="flag">{c.flag}</div>
        <h2>{tr('confirm.title', { c: name })}</h2>
        <div style={{ opacity: 0.85 }}>{tr('country.pop')}: <b>{fmt(c.pop, lang)}</b> · {tr('country.health')}: <b>{c.hc}/100</b> · {Math.round(c.pop / c.area)} {tr('country.dens')}</div>
        <TraitChips idx={idx} />
        <div style={{ fontSize: 14, opacity: 0.8 }}>
          {AIR_HUBS.includes(idx) ? '✈ ' + tr('confirm.airports') + ' · ' : ''}
          {nbs.length ? tr('confirm.neighbors') + ': ' + nbs.map((n) => (lang === 'es' ? n.es : n.name)).join(', ') : '🏝️'}
        </div>
        <div className="btns">
          <button className="silver small" autoFocus onClick={onGo}>{tr('confirm.go')}</button>
          <button className="silver small blue" onClick={onCancel}>{tr('confirm.change')}</button>
        </div>
        </Fit>
      </div>
    </div>
  );
}
