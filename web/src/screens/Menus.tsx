import { DATA_SOURCE, WORLD as W } from '../game/world';
import { getRanking, playerId, remote, type Metric, type Row } from '../ranking';
import { levelById, PATHOGENS, SPECIAL_TYPES, STANDARD_TYPES, type Level, type PathogenType } from '../game/levels';
import type { Difficulty } from '../game/types';
import { fmt } from '../i18n';
import { campaignPoints, currentChapter, isLevelUnlocked, loadSave, useStore } from '../store';
import { BackBtn, Backdrop, Dna, PathogenArt, Screen, Silver } from '../ui';
import { useTr } from '../useTr';
import MapStage, { ViewToggle } from '../components/MapStage';
import ConfirmStart from '../components/ConfirmStart';
import { TraitChips } from '../components/TraitChips';
import Legend from '../components/Legend';
import { useEffect, useState } from 'react';
import { FeedbackButton, GithubLink } from '../components/Feedback';
import { p0Of } from '../game/modes';
import { SPECIAL_UPGRADES } from '../game/special_upgrades';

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
        <GithubLink />
        <FeedbackButton />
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

/** Ilustracion de cada nivel: escena con emojis grandes que dicen de que trata + el icono del patogeno. */
const LEVEL_SCENE: Record<number, { e: string[]; bg: string }> = {
  1: { e: ['🧍', '🤒', '🌍'], bg: 'linear-gradient(135deg,#7a1230,#2a0814)' },
  2: { e: ['🤧', '❄️', '🌡️'], bg: 'linear-gradient(135deg,#2a4f7a,#0e1a2c)' },
  3: { e: ['💊', '🦠', '🛡️'], bg: 'linear-gradient(135deg,#5a2a6e,#1c0a26)' },
  4: { e: ['🏝️', '🌊', '✈️'], bg: 'linear-gradient(135deg,#0f6a8a,#08202c)' },
  5: { e: ['🍄', '🌧️', '🌿'], bg: 'linear-gradient(135deg,#4a6b2a,#13200a)' },
  6: { e: ['☠️', '🌍', '💀'], bg: 'linear-gradient(135deg,#6a1010,#1a0404)' },
  7: { e: ['🚨', '🏥', '😷'], bg: 'linear-gradient(135deg,#8a4a0a,#2a1404)' },
  8: { e: ['☄️', '🔥', '🌋'], bg: 'linear-gradient(135deg,#7a1a05,#1a0602)' },
  9: { e: ['🧠', '🪱', '🤫'], bg: 'linear-gradient(135deg,#8a5a1a,#2a1a08)' },
  10: { e: ['🧟', '⚰️', '🌑'], bg: 'linear-gradient(135deg,#2a2a2a,#050505)' },
  11: { e: ['🐒', '🧬', '🌴'], bg: 'linear-gradient(135deg,#8a7a1a,#2a2208)' },
  12: { e: ['🌙', '👁️', '🦇'], bg: 'linear-gradient(135deg,#3a1a7a,#0a0420)' },
  13: { e: ['💎', '👽', '🛸'], bg: 'linear-gradient(135deg,#2a7a3a,#071a0c)' },
};
function LevelArt({ id, type }: { id: number; type: PathogenType }) {
  const sc = LEVEL_SCENE[id] ?? { bg: `linear-gradient(135deg, hsl(${(id * 47) % 360} 55% 22%), hsl(${(id * 47 + 60) % 360} 60% 38%))`, e: ['🧬', '🌍', '🔬'] };
  return (
    <div className="lvl-scene" style={{ background: sc?.bg }}>
      <span className="ls-main">{sc?.e[0]}</span>
      <span className="ls-a">{sc?.e[1]}</span>
      <span className="ls-b">{sc?.e[2]}</span>
      <span className="ls-badge"><PathogenArt type={type} /></span>
    </div>
  );
}

export function LevelsScreen() {
  const { tr, lang } = useTr();
  const go = useStore((s) => s.go);
  const progress = useStore((s) => s.progress);
  const startSetup = useStore((s) => s.startSetup);
  const es = lang === 'es';
  const cur = currentChapter(progress);
  const [sel, setSel] = useState(cur);
  useEffect(() => { setSel(cur); }, [cur]); // al superar un capitulo la tarjeta avanza al siguiente
  const lv = levelById(sel)!;
  const info = PATHOGENS[lv.type];
  const st = progress.stars[sel] ?? 0;
  const best = progress.best?.[sel] ?? 0;
  const locked = !isLevelUnlocked(progress, sel);
  const status = locked ? (es ? `Bloqueado: gana el capítulo ${sel - 1}` : `Locked: win chapter ${sel - 1}`) : st > 0 ? (es ? 'Superado' : 'Cleared') : sel === cur ? (es ? 'Capítulo actual' : 'Current chapter') : (es ? 'Pendiente' : 'Pending');
  const first = Math.max(1, Math.min(sel - 5, cur + 4 - 11));
  const dots = Array.from({ length: 12 }, (_, i) => first + i);
  return (
    <Backdrop>
      <BackBtn onClick={() => go('play')} />
      <Screen>
        <h1 className="title">{tr('level.title')}</h1>
        <p className="lvl-sub">{es ? 'Campaña progresiva: para jugar el capítulo N+1 debes GANAR el capítulo N.' : 'Progressive campaign: you must WIN chapter N to play chapter N+1.'} <b>{es ? `Capítulos superados: ${Object.values(progress.stars).filter((x) => x > 0).length}` : `Cleared: ${Object.values(progress.stars).filter((x) => x > 0).length}`}</b></p>
        <div className="chapcard" key={sel}>
          <div className="chap-art"><LevelArt id={lv.id} type={lv.type} /></div>
          <div className="chap-body">
            <div className="lvl-n">{es ? 'Capítulo' : 'Chapter'} {lv.id} · {info.name[lang]} · {tr('new.' + lv.difficulty)}</div>
            <h2>{lv.name[lang]}</h2>
            <p className={`chap-status ${st > 0 ? 'ok' : ''} ${locked ? 'lock' : ''}`}>{locked ? '🔒 ' : st > 0 ? '✔ ' : sel === cur ? '▶ ' : '○ '}{status}</p>
            <p><b>{objText(lv, tr)}</b></p>
            <p>{lv.desc[lang]}</p>
            <p className="chap-tip">💡 {lv.tip[lang]}</p>
            <p className="stars">{'★'.repeat(st)}<span style={{ opacity: 0.3 }}>{'★'.repeat(3 - st)}</span> {best > 0 && <small>· {es ? 'Mejor' : 'Best'}: {fmt(best, lang)}</small>}</p>
            <button className="silver" disabled={locked} onClick={() => startSetup({ level: lv.id, name: DEFAULT_NAME, difficulty: lv.difficulty, autoCollect: false, pathogen: lv.type })}>
              {locked ? '🔒 ' : ''}{st > 0 ? (es ? 'Repetir capítulo' : 'Replay chapter') : (es ? 'Jugar capítulo' : 'Play chapter')} {lv.id}
            </button>
          </div>
        </div>
        <div className="chapstrip">
          <button disabled={sel <= 1} onClick={() => setSel(sel - 1)}>◂</button>
          {dots.map((n) => {
            const stn = progress.stars[n] ?? 0, lk = !isLevelUnlocked(progress, n);
            return <button key={n} className={`${n === sel ? 'on' : ''} ${stn > 0 ? 'done' : n === cur ? 'now' : ''} ${lk ? 'lk' : ''}`} onClick={() => setSel(n)} title={`${es ? 'Capítulo' : 'Chapter'} ${n}`}>{n}<small>{lk ? '🔒' : stn > 0 ? '★'.repeat(stn) : '▶'}</small></button>;
          })}
          <button onClick={() => setSel(sel + 1)}>▸</button>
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
        {info.special && (() => { const r = SPECIAL_UPGRADES.filter((u) => u.only === t && u.requires.length === 0); return <p className="kit"><b>🧬 {p0Of(t)}</b> {lang === 'es' ? 'ADN inicial' : 'start DNA'} · {r.map((u) => `${u.name[lang]} ${u.cost}`).join(' · ')}</p>; })()}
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
  const lv = setup.level ? levelById(setup.level) : null;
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
  const lv = setup?.level ? levelById(setup.level) : null;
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
  const [metric, setMetric] = useState<Metric>('stars');
  const [rows, setRows] = useState<Row[]>([]);
  const es = lang === 'es';
  const myScore = campaignPoints(progress);
  const resetScores = useStore((s) => s.resetScores);
  useEffect(() => {
    let live = true;
    void getRanking(metric, { id: playerId(), name: es ? 'Tú' : 'You', stars: total, score: myScore, worlds: cleared }).then((r) => { if (live) setRows(r); });
    return () => { live = false; };
  }, [metric, total, myScore, cleared, es]);
  return (
    <Backdrop>
      <BackBtn onClick={() => go('menu')} />
      <Screen>
        <h1 className="title">{tr('progress.title')}</h1>
        <div className="panel-text">
          <div className="row-title">{es ? 'Ranking' : 'Leaderboard'} {remote() ? '🌐' : (es ? '(local)' : '(local)')}</div>
          <div className="lvl-tabs">
            {(['stars', 'score', 'worlds'] as Metric[]).map((m) => <button key={m} className={metric === m ? 'on' : ''} onClick={() => setMetric(m)}>{m === 'stars' ? (es ? 'Estrellas' : 'Stars') : m === 'score' ? (es ? 'Puntaje' : 'Score') : (es ? 'Mundos' : 'Worlds')}</button>)}
          </div>
          <button className="silver small" style={{ margin: '4px 0' }} onClick={() => { if (window.confirm(es ? '¿Reiniciar todos los puntajes y el progreso?' : 'Reset all scores and progress?')) resetScores(); }}>{es ? 'Reiniciar puntajes' : 'Reset scores'}</button>
          <div className="scores">
            {rows.slice(0, 8).map((r) => <div key={r.id}><span>{r.rank}. {r.name}</span><b>{r.stars} ★ · {fmt(r.score, lang)} · {r.worlds}</b></div>)}
          </div>
          <p>{tr('progress.levels')}: <b>{cleared}</b> · {tr('progress.stars')}: <b>{total}</b> ★</p>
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
          <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'center' }}><GithubLink className="silver small" label /><FeedbackButton className="silver small" label /></div>
        </div>
      </Screen>
    </Backdrop>
  );
}
