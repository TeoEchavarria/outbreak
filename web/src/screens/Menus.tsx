import { DATA_SOURCE, WORLD as W } from '../game/world';
import { LEVELS, PATHOGENS, SPECIAL_TYPES, STANDARD_TYPES, type Level, type PathogenType } from '../game/levels';
import type { Difficulty } from '../game/types';
import { fmt } from '../i18n';
import { loadSave, useStore } from '../store';
import { BackBtn, Backdrop, Dna, PathogenArt, Screen, Silver } from '../ui';
import { useTr } from '../useTr';
import MapStage, { ViewToggle } from '../components/MapStage';
import ConfirmStart from '../components/ConfirmStart';
import { TraitChips } from '../components/TraitChips';
import Legend from '../components/Legend';
import { useState } from 'react';

const DEFAULT_NAME = '';

export function MainMenu() {
  const { tr, lang } = useTr();
  const audioOn = useStore((s) => s.audioOn);
  const go = useStore((s) => s.go);
  const setLang = useStore((s) => s.setLang);
  return (
    <Backdrop>
      <div className="corner tl">
        <button className="iconbtn" onClick={() => setLang(lang === 'es' ? 'en' : 'es')} title={tr('lang')}>🌐</button>
        <button className="iconbtn" onClick={() => useStore.getState().toggleAudio()} title="Sonido">{audioOn ? '🔊' : '🔇'}</button>
        <button className="iconbtn" onClick={() => go('about')} title={tr('menu.about')}>i</button>
      </div>
      <Screen>
        <h1 className="title" style={{ marginTop: '4vh', fontSize: 'min(9vh, 14vw)', letterSpacing: 2 }}>OUTBREAK<span style={{ opacity: 0.7 }}>;;</span></h1>
        <p style={{ marginTop: -10, marginBottom: 6, opacity: 0.9, textAlign: 'center' }}>{tr('app.tagline')}</p>
        <div className="menu-col">
          <Silver className="segs" onClick={() => go('play')}>{tr('menu.play')}</Silver>
          <Silver className="segs" onClick={() => go('howto')}>{tr('menu.howto2')}</Silver>
          <Silver className="segs" onClick={() => go('progress')}>{tr('menu.progress')}</Silver>
        </div>
      </Screen>
    </Backdrop>
  );
}

export function PlayMenu() {
  const { tr } = useTr();
  const go = useStore((s) => s.go);
  const startSetup = useStore((s) => s.startSetup);
  const continueGame = useStore((s) => s.continueGame);
  const save = loadSave();
  return (
    <Backdrop>
      <BackBtn onClick={() => go('menu')} />
      <Screen>
        <h1 className="title">{tr('play.title')}</h1>
        <div className="cards" style={{ marginTop: '3vh' }}>
          <div className="card3 red" onClick={() => go('levels')}>
            <h2>{tr('play.campaign')}</h2>
            <div className="art"><PathogenArt type="virus" /></div>
            <p><b>{tr('play.campaignD')}</b></p>
          </div>
          <div className="card3 orange" onClick={() => startSetup({ level: 0, name: DEFAULT_NAME, difficulty: 'normal', autoCollect: false, pathogen: 'virus' }, 'type')}>
            <h2>{tr('play.free')}</h2>
            <div className="art"><PathogenArt type="bacteria" /></div>
            <p><b>{tr('play.freeD')}</b></p>
          </div>
          <div className="card3 tinted" style={{ ['--tint' as string]: '#5b2d9e' } as React.CSSProperties} onClick={() => useStore.getState().startLab('virus')}>
            <h2>{tr('play.lab')}</h2>
            <div className="art"><PathogenArt type="shadow" /></div>
            <p><b>{tr('play.labD')}</b></p>
          </div>
          <div className={`card3 blue ${save ? '' : 'dim'}`} onClick={() => save && continueGame()}>
            <h2>{tr('play.continue')}</h2>
            <div className="art"><PathogenArt type="fungus" /></div>
            <p><b>{tr('play.continueD')}</b></p>
            <p style={{ opacity: 0.85 }}>{save ? tr('menu.continueInfo', { day: save.tick, name: save.name, pct: Math.round(((save.totals.i + save.totals.d) / W.totalPop) * 100) }) : tr('play.none')}</p>
          </div>
        </div>
      </Screen>
    </Backdrop>
  );
}

const objText = (lv: Level, tr: (k: string, p?: Record<string, string | number>) => string) => {
  const o = lv.objective;
  switch (o.kind) {
    case 'extinction': return tr('obj.extinction');
    case 'countries': return tr('obj.countries', { n: o.n });
    case 'infectedPct': return tr('obj.infectedPct', { pct: o.pct });
    case 'deadPct': return tr('obj.deadPct', { pct: o.pct });
  }
};
export { objText };

export function LevelsScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const progress = useStore((s) => s.progress);
  const startSetup = useStore((s) => s.startSetup);
  return (
    <Backdrop>
      <BackBtn onClick={() => go('play')} />
      <Screen>
        <h1 className="title">{tr('level.title')}</h1>
        <div className="grid-levels">
          {LEVELS.map((lv) => {
            const info = PATHOGENS[lv.type];
            const st = progress.stars[lv.id] ?? 0;
            return (
              <div key={lv.id} className={`card3 ${info.special ? 'tinted' : ''}`} style={info.color ? ({ ['--tint' as string]: info.color } as React.CSSProperties) : undefined}
                onClick={() => startSetup({ level: lv.id, name: DEFAULT_NAME, difficulty: lv.difficulty, autoCollect: false, pathogen: lv.type })}>
                <div className="lvl-n">{tr('level.label', { n: lv.id })} · {info.name[lang]} · {tr('new.' + lv.difficulty)}</div>
                <h2 style={{ fontSize: 'clamp(18px,3vh,26px)' }}>{lv.name[lang]}</h2>
                <div className="art" style={{ minHeight: 70 }}><PathogenArt type={lv.type} /></div>
                <p>{objText(lv, tr)}</p>
                <p className="stars">{'★'.repeat(st)}<span style={{ opacity: 0.3 }}>{'★'.repeat(3 - st)}</span></p>
              </div>
            );
          })}
        </div>
      </Screen>
    </Backdrop>
  );
}

export function TypeScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const updateSetup = useStore((s) => s.updateSetup);
  const choose = (t: PathogenType) => { updateSetup({ pathogen: t }); go('difficulty'); };
  const card = (t: PathogenType) => {
    const info = PATHOGENS[t];
    return (
      <div key={t} className={`card3 ${info.special ? 'tinted' : ''}`} style={{ flex: '0 1 clamp(140px, 17vw, 230px)', ...(info.color ? { ['--tint' as string]: info.color } : {}) } as React.CSSProperties} onClick={() => choose(t)}>
        <h2>{info.name[lang]}</h2>
        <div className="art"><PathogenArt type={t} /></div>
        <p>{info.desc[lang]}</p>
      </div>
    );
  };
  return (
    <Backdrop>
      <BackBtn onClick={() => go('play')} />
      <Screen>
        <h1 className="title">{tr('type.title')}</h1>
        <div className="cards compact">{STANDARD_TYPES.map(card)}</div>
        <div className="row-title">★ {lang === 'es' ? 'Tipos especiales' : 'Special types'}</div>
        <div className="cards compact">{SPECIAL_TYPES.map(card)}</div>
      </Screen>
    </Backdrop>
  );
}

export function DifficultyScreen() {
  const { tr } = useTr();
  const go = useStore((s) => s.go);
  const updateSetup = useStore((s) => s.updateSetup);
  const pick = (d: Difficulty) => { updateSetup({ difficulty: d }); go('name'); };
  const Card = ({ d, n }: { d: Difficulty; n: number }) => (
    <div className="card3" onClick={() => pick(d)} style={{ maxWidth: 340 }}>
      <h2>{tr('new.' + d)}</h2>
      <div className="art"><Dna n={n} /></div>
      <p><b>{tr(`diff.${d}T`)}</b></p>
      <ul><li>{tr(`diff.${d}1`)}</li><li>{tr(`diff.${d}2`)}</li><li>{tr(`diff.${d}3`)}</li></ul>
    </div>
  );
  return (
    <Backdrop>
      <BackBtn onClick={() => go('type')} />
      <Screen>
        <h1 className="title">{tr('diff.title')}</h1>
        <div className="cards" style={{ marginTop: '3vh' }}>
          <Card d="casual" n={2} /><Card d="normal" n={3} /><Card d="brutal" n={4} />
        </div>
      </Screen>
    </Backdrop>
  );
}

export function NameScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const setup = useStore((s) => s.setup);
  const updateSetup = useStore((s) => s.updateSetup);
  if (!setup) return null;
  const lv = setup.level ? LEVELS.find((l) => l.id === setup.level) : null;
  return (
    <Backdrop>
      <BackBtn onClick={() => go(lv ? 'levels' : 'difficulty')} />
      <Screen>
        <h1 className="title">{tr('name.title')}</h1>
        <div className="field">
          {lv && (
            <div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{tr('level.label', { n: lv.id })}: {lv.name[lang]}</div>
              <div style={{ opacity: 0.9 }}>{tr('level.objective')}: {objText(lv, tr)}</div>
              <div style={{ opacity: 0.8, fontSize: 14 }}>{tr('level.par', { n: lv.par })}</div>
              <div style={{ color: '#ffe08a', fontSize: 14, marginTop: 4 }}>💡 {lv.tip[lang]}</div>
            </div>
          )}
          <label htmlFor="pname">{tr('new.name')}</label>
          <input id="pname" type="text" autoFocus maxLength={22} placeholder={tr('new.namePh')} value={setup.name}
            onChange={(e) => updateSetup({ name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && go('pick')} />
          <label className="check">
            <input type="checkbox" checked={setup.autoCollect} onChange={(e) => updateSetup({ autoCollect: e.target.checked })} />
            <span>{tr('new.auto')}<small>{tr('new.autoD')}</small></span>
          </label>
          <Silver className="segs" onClick={() => go('pick')}>{tr('new.next')}</Silver>
        </div>
      </Screen>
    </Backdrop>
  );
}

export function PickScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const setup = useStore((s) => s.setup);
  const pickStart = useStore((s) => s.pickStart);
  const hover = useStore((s) => s.hover);
  const [cand, setCand] = useState<string | null>(null);
  const lv = setup?.level ? LEVELS.find((l) => l.id === setup.level) : null;
  const allowed = lv?.start ?? null;
  const c = hover !== null ? W.countries[hover] : null;
  const ok = c && (!allowed || allowed.includes(c.id));
  return (
    <div className="game">
      <MapStage mode="pick" allowed={allowed} onPick={setCand} />
      {cand && <ConfirmStart id={cand} onGo={() => pickStart(cand)} onCancel={() => setCand(null)} />}
      <div className="hud">
        <div className="layerbtn" style={{ top: 14, right: 14 }}><ViewToggle /></div>
        <button className="silver backbtn" onClick={() => go('name')} aria-label="Back" style={{ pointerEvents: 'auto' }}>◂</button>
        <div className="cyanbox newsbar" style={{ cursor: 'default', height: 'auto', padding: '10px 16px', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
          <b style={{ fontSize: 'clamp(16px,3vh,24px)' }}>{tr('pick.title')}</b>
          <span style={{ fontSize: 13, opacity: 0.85 }}>{allowed ? tr('level.startOnly', { list: allowed.map((id) => W.countries[W.index.get(id)!][lang === 'es' ? 'es' : 'name']).join(', ') }) : tr('pick.hint')}</span>
        </div>
        <Legend />
        {c && (
          <div className="cyanbox ctry" style={{ top: 'auto', bottom: 14, left: '50%', transform: 'translateX(-50%)', textAlign: 'center' }}>
            <h3>{c.flag} {lang === 'es' ? c.es : c.name}</h3>
            <div>{tr('country.pop')}: {fmt(c.pop, lang)}</div>
            <div>{tr('country.health')}: {c.hc}/100 · {Math.round(c.pop / c.area)} {tr('country.dens')}</div>
            <TraitChips idx={hover!} />
            {!ok && <div className="tag bad">{tr('level.locked')}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function HowTo() {
  const { tr } = useTr();
  const go = useStore((s) => s.go);
  return (
    <Backdrop>
      <BackBtn onClick={() => go('menu')} />
      <Screen>
        <h1 className="title">{tr('howto.title')}</h1>
        <div className="panel-text">
          <ol>{[1, 2, 3, 4, 5, 6].map((n) => <li key={n}>{tr('howto.' + n)}</li>)}</ol>
          <p className="tip">{tr('howto.tip')}</p>
          <p className="small" style={{ marginTop: 8 }}>{tr('howto.keys')}</p>
          <p className="small" style={{ marginTop: 8 }}>{tr('disclaimer')}</p>
        </div>
      </Screen>
    </Backdrop>
  );
}

export function ProgressScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const progress = useStore((s) => s.progress);
  const best = useStore((s) => s.best);
  const total = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const cleared = Object.values(progress.stars).filter((x) => x > 0).length;
  return (
    <Backdrop>
      <BackBtn onClick={() => go('menu')} />
      <Screen>
        <h1 className="title">{tr('progress.title')}</h1>
        <div className="panel-text">
          <p>{tr('progress.levels')}: <b>{cleared}/{LEVELS.length}</b> · {tr('progress.stars')}: <b>{total}/{LEVELS.length * 3}</b> ★</p>
          <div className="row-title">{tr('menu.best')}</div>
          <div className="scores">
            {best.length === 0 && <div>{tr('menu.noBest')}</div>}
            {best.map((b, i) => (
              <div key={i}><span>{i + 1}. {b.name} {b.won ? '🏆' : ''} {b.level ? `(${tr('level.label', { n: b.level })})` : ''}</span><b>{fmt(b.score, lang)} · {b.days} {tr('end.days').toLowerCase()}</b></div>
            ))}
          </div>
        </div>
      </Screen>
    </Backdrop>
  );
}

export function AboutScreen() {
  const { tr } = useTr();
  const go = useStore((s) => s.go);
  return (
    <Backdrop>
      <BackBtn onClick={() => go('menu')} />
      <Screen>
        <h1 className="title">{tr('about.title')}</h1>
        <div className="panel-text">
          <p>{tr('about.text')}</p>
          <p className="small" style={{ marginTop: 10 }}>{DATA_SOURCE}</p>
          <p className="small" style={{ marginTop: 10 }}>{tr('disclaimer')}</p>
        </div>
      </Screen>
    </Backdrop>
  );
}
