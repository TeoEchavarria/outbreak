import { TRAIT_LABEL } from '../game/traits';
import { WORLD as W } from '../game/world';
import { useTr } from '../useTr';

export function TraitChips({ idx }: { idx: number }) {
  const { lang } = useTr();
  return (
    <div className="chips">
      {W.traits[idx].tags.map((t) => {
        const l = TRAIT_LABEL[t];
        return <span key={t} className={`chip ${l.tone}`}>{l.icon} {l[lang]}</span>;
      })}
    </div>
  );
}
