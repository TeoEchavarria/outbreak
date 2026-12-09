import { useEffect, useRef, useState } from 'react';
import { gameDate, hasIntel } from '../game/engine';
import { levelById, objectiveProgress, PATHOGENS, type PathogenType } from '../game/levels';
import { fmt, fmtShort } from '../i18n';
import { WORLD as W } from '../game/world';
import { objText } from '../screens/Menus';
import { useStore } from '../store';
import { useTr } from '../useTr';
import { Evolution } from './Evolution';
import MapStage, { ViewToggle } from './MapStage';
import { TraitChips } from './TraitChips';
import Legend from './Legend';
import AbilityBar from './AbilityBar';
import DnaCounter from './DnaCounter';
import WorldIntel from './WorldIntel';
import { FeedbackButton, GithubLink } from './Feedback';
import PulseBar from './PulseBar';
import { useDnaSounds } from './useDnaSounds';
import * as audio from '../game/audio';
import { CARD_DECK, WORLD_EVENTS, isGood, type Mods } from '../game/worldEvents';
import Fit from './Fit';
import LabPanel from './LabPanel';
import { UPGRADE_BY_ID } from '../game/upgrades';
import type { GameState, NewsItem } from '../game/types';

const SPEEDS: [number, string][] = [[0, '❚❚'], [1, '▶'], [1.5, '▶▶'], [1.75, '▶▶▶']];


export function newsText(n: NewsItem, tr: (k: string, p?: Record<string, string | number>) => string, lang: 'es' | 'en') {
  if (n.k === 'wev') {
    const ev = WORLD_EVENTS.find((e) => e.id === n.p.e);
    const f = Number(n.p.f);
    return ev ? '🌍 ' + ev[lang].replace('{r}', n.p.r ? tr('region.' + n.p.r) : '') + (f > 0 ? ' ▲' : f < 0 ? ' ▼' : '') : '';
  }
  if (n.k === 'wcard') { const c = CARD_DECK.flatMap((d) => d.cards).find((x) => x.id === n.p.e); return c ? '📜 ' + c.title[lang] : ''; }
  const p: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(n.p)) {
    if (k === 'c') { const c = W.countries[W.index.get(String(v)) ?? 0]; p.c = `${c.flag} ${lang === 'es' ? c.es : c.name}`; }
    else if (k === 'r') p.r = tr('region.' + v);
    else if (k === 'u') p.u = UPGRADE_BY_ID.get(String(v))?.name[lang] ?? String(v);
    else p[k] = v;
  }
  return tr('news.' + n.k, p);
}

export default function GameScreen() {
  const { tr, lang } = useTr();
  const g = useStore((s) => s.game)!;
  useStore((s) => s.version);
  const speed = useStore((s) => s.speed);
  const setSpeed = useStore((s) => s.setSpeed);
  const tick = useStore((s) => s.tick);
  const upgradesOpen = useStore((s) => s.upgradesOpen);
  const newsOpen = useStore((s) => s.newsOpen);
  const toggleUpgrades = useStore((s) => s.toggleUpgrades);
  const toggleNews = useStore((s) => s.toggleNews);
  const layer = useStore((s) => s.layer);
  const setLayer = useStore((s) => s.setLayer);
  const hover = useStore((s) => s.hover);
  const armed = useStore((s) => s.armed);
  const audioOn = useStore((s) => s.audioOn);
  const selected = useStore((s) => s.selected);
  const quit = useStore((s) => s.quitToMenu);
  const setLang = useStore((s) => s.setLang);
  const [world, setWorld] = useState(false);
  const [menu, setMenu] = useState(false);
  const [lastSpeed, setLastSpeed] = useState(1);
  const [endClosed, setEndClosed] = useState(false);
  useDnaSounds(g);
  const over = g.status !== 'playing';
  const lv = g.level ? levelById(g.level) : null;

  // pausa automatica mientras haya un panel abierto (tiempo para decidir)
  const resume = useRef(0);
  const anyOpen = upgradesOpen || newsOpen || world || menu;
  useEffect(() => {
    const cur = useStore.getState().speed;
    if (anyOpen) {
      if (cur > 0) { resume.current = cur; setSpeed(0); }
    } else if (resume.current > 0) {
      if (!useStore.getState().game || useStore.getState().game!.status === 'playing') setSpeed(resume.current);
      resume.current = 0;
    }
  }, [anyOpen, setSpeed]);

  // bucle de juego: 1x = 1 dia por segundo
  useEffect(() => {
    if (speed <= 0 || over) return;
    const id = setInterval(tick, 1000 / speed);
    return () => clearInterval(id);
  }, [speed, over, tick]);

  useEffect(() => { if (speed > 0) setLastSpeed(speed); }, [speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') { useStore.getState().arm(null); toggleUpgrades(false); toggleNews(false); setWorld(false); setMenu(false); return; }
      if (anyOpen && (e.code === 'Space' || (e.key >= '1' && e.key <= '3'))) return;
      if (e.code === 'Space') { e.preventDefault(); setSpeed(speed > 0 ? 0 : lastSpeed); }
      else if (e.key >= '1' && e.key <= '3') setSpeed([1, 1.5, 1.75][Number(e.key) - 1]);
      else if (e.key === 'u' || e.key === 'U') toggleUpgrades();
      else if (e.key === 'n' || e.key === 'N') toggleNews();
      else if (e.key === 'm' || e.key === 'M') useStore.getState().toggleAudio();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [speed, lastSpeed, setSpeed, toggleUpgrades, toggleNews, anyOpen]);

  const t = g.totals;
  const d = gameDate(g);
  const dd = (n: number) => String(n).padStart(2, '0');
  const lastNews = g.news[g.news.length - 1];
  const [banner, setBanner] = useState<string | null>(null);
  const pickCard = useStore((s) => s.pickCard);
  const cardPending = !!g.card;
  useEffect(() => { if (cardPending) useStore.getState().setSpeed(0); }, [cardPending]); // decidir con el juego en pausa
  useEffect(() => {
    const n = g.news[g.news.length - 1];
    if (!n || !/^cure(25|50|75)$/.test(n.k) || g.tick - n.t > 1) return;
    setBanner(n.k); audio.sfx('alert');
    const id = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(id);
  }, [g.news.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const cIdx = hover ?? selected;
  const pHealthy = (t.s / W.totalPop) * 100, pInf = (t.i / W.totalPop) * 100, pDead = (t.d / W.totalPop) * 100;
  const prog = lv ? objectiveProgress(lv.objective, t, W.totalPop) : 0;
  const info = PATHOGENS[g.pathogen as PathogenType];

  return (
    <div className={`game ${armed ? 'armed' : ''}`}>
      <MapStage mode="play" tint={upgradesOpen} />
      <div className="hud" style={{ display: upgradesOpen ? 'none' : undefined }}>
        <button className="gear" onClick={() => setMenu(true)} aria-label="menu">⚙</button>
        <div className="cyanbox newsbar" onClick={() => toggleNews(true)}>
          <span className="chip">📰 {tr('hud.news')}</span>
          {banner && <div className={`cbanner ${banner}`} onClick={() => setBanner(null)}>⚕ {tr('banner.' + banner)}</div>}
          <span className="txt" key={g.news.length}>{lastNews ? newsText(lastNews, tr, lang) : tr('news.empty')}</span>
        </div>
        <div className="cyanbox datebox">
          <div className="d">{dd(d.getDate())} {dd(d.getMonth() + 1)} {d.getFullYear()}</div>
          <div className="speeds">
            {SPEEDS.map(([s, label]) => <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)} title={s === 0 ? tr('hud.pause') : `${s}x`}>{label}</button>)}
          </div>
        </div>
        {lv && (
          <div className="cyanbox objective">
            <span>🎯 {objText(lv, tr)}</span>
            <span className="bar"><i style={{ width: prog * 100 + '%' }} /></span>
            <b>{Math.round(prog * 100)}%</b>
          </div>
        )}
        <div className="layerbtn">
          <button className={layer === 'infection' ? 'on' : ''} onClick={() => setLayer('infection')}>{tr('hud.layer.infection')}</button>
          <button className={layer === 'response' ? 'on' : ''} onClick={() => setLayer('response')}>{tr('hud.layer.response')}</button>
          <button className={layer === 'wealth' ? 'on' : ''} onClick={() => setLayer('wealth')}>{tr('hud.layer.wealth')}</button>
          <ViewToggle />
          <button onClick={() => useStore.getState().toggleAudio()} title={tr('audio.on')}>{audioOn ? '🔊' : '🔇'}</button>
        </div>
        {cIdx !== null && <CountryCard idx={cIdx} g={g} />}
        <Legend />
        <AbilityBar />
        {!anyOpen && <div className="leftdock"><WorldIntel g={g} /><PulseBar g={g} /></div>}
        {g.card && (
          <div className="cardmodal" onClick={(e) => e.stopPropagation()}>
            <h2>{CARD_DECK[g.card.deck].headline[lang]}</h2>
            <div className="cards">
              {CARD_DECK[g.card.deck].cards.map((c, i) => (
                <button key={c.id} className={`card ${c.type}`} onClick={() => pickCard(i)}>
                  <b>{c.title[lang]}</b>
                  <span>{c.summary[lang]}</span>
                  <div className="fxs">{(Object.entries(c.fx) as [keyof Mods, number][]).filter(([, v]) => v !== 0).map(([k, v]) => <i key={k} className={isGood(k, v) ? 'pos' : 'neg'}>{isGood(k, v) ? '▲' : '▼'} {tr('mod.' + k)} {v > 0 ? '+' : ''}{Math.round(v * 100)}%</i>)}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        {g.sandbox && <LabPanel />}

        <div className="bl">
          <DnaCounter g={g} />
          <button className="silver bigbtn" onClick={() => toggleUpgrades(true)}>{tr('hud.upgrades')}</button>
        </div>
        <div className="bc cyanbox">
          <div className="popbar">
            <div className="l">☣ {tr('hud.infected')} <b>{fmtShort(t.i, lang)}</b></div>
            <div className="mid" title={g.name}>{g.name}</div>
            <div className="r">💀 {tr('hud.dead')} <b style={{ color: '#fff' }}>{fmtShort(t.d, lang)}</b></div>
          </div>
          <div className="stack"><i className="h" style={{ width: pHealthy + '%' }} /><i className="i" style={{ width: pInf + '%' }} /><i className="d" style={{ width: pDead + '%' }} /></div>
        </div>
        <div className="br">
          <div className="cyanbox stat"><span>🧪 {tr('hud.cure')}</span><b>{g.cure.started ? (hasIntel(g) ? Math.round(g.cure.progress) + '%' : '~' + Math.round(g.cure.progress / 10) * 10 + '%') : '0%'}</b></div>
          <div className="cure-meter" style={{ position: 'absolute', left: 10, right: 10, bottom: 70, display: 'none' }}><i style={{ width: g.cure.progress + '%' }} /></div>
          <button className="silver bigbtn blue" onClick={() => setWorld(true)}>{tr('game.world')}</button>
        </div>
      </div>

      {upgradesOpen && <Evolution g={g} />}

      {world && <WorldSheet g={g} onClose={() => setWorld(false)} lvText={lv ? objText(lv, tr) : ''} prog={prog} info={info?.name[lang] ?? ''} />}
      {newsOpen && (
        <div className="modal" onClick={() => toggleNews(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <Fit maxVh={78}>
              <h2>📰 {tr('news.title')}</h2>
              <div className="newslist">{g.news.slice(-12).map((n, i) => <div key={i}><small>{tr('hud.day')} {n.t}</small>{newsText(n, tr, lang)}</div>)}</div>
              <div style={{ marginTop: 12, textAlign: 'right' }}><button className="silver small" onClick={() => toggleNews(false)}>{tr('up.close')}</button></div>
            </Fit>
          </div>
        </div>
      )}
      {menu && (
        <div className="modal">
          <div className="sheet" style={{ width: 'min(380px, 90vw)' }}>
            <Fit maxVh={78}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2>{tr('hud.menu')}</h2>
                <button className="silver" onClick={() => setMenu(false)}>{tr('hud.play')}</button>
                <button className="silver" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>🌐 {tr('lang')}</button>
                <button className="silver" onClick={() => useStore.getState().toggleAudio()}>{audioOn ? '🔊 ' + tr('audio.on') : '🔇 ' + tr('audio.off')}</button>
                <div style={{ display: 'flex', gap: 8 }}><GithubLink className="silver small" label /><FeedbackButton className="silver small" label /></div>
                <button className="silver" onClick={() => { resume.current = 0; setMenu(false); quit(); }}>{tr('menu.back')}</button>
              </div>
            </Fit>
          </div>
        </div>
      )}
      {over && !endClosed && <EndScreen g={g} onView={() => setEndClosed(true)} />}
    </div>
  );
}

function CountryCard({ idx, g }: { idx: number; g: GameState }) {
  const { tr, lang } = useTr();
  const c = W.countries[idx], s = g.countries[idx];
  const pop = c.pop;
  return (
    <div className="cyanbox ctry">
      <h3>{c.flag} {lang === 'es' ? c.es : c.name}</h3>
      <div className="bar3"><i style={{ width: (s.s / pop) * 100 + '%', background: '#5fd06c' }} /><i style={{ width: (s.i / pop) * 100 + '%', background: '#ff2a46' }} /><i style={{ width: (s.d / pop) * 100 + '%', background: '#0c0306' }} /></div>
      <div className="row"><span>{tr('country.pop')}</span><b>{fmtShort(pop, lang)}</b></div>
      <div className="row"><span>{tr('hud.infected')}</span><b style={{ color: '#ff6b7e' }}>{fmt(s.i, lang)}</b></div>
      <div className="row"><span>{tr('hud.dead')}</span><b>{fmt(s.d, lang)}</b></div>
      <div className="row"><span>{tr('country.health')}</span><b>{c.hc}/100</b></div>
      <TraitChips idx={idx} />
      <div className="row"><span>{tr('country.climate')}</span><b>{c.temp > 62 ? tr('country.hot') : c.temp < 38 ? tr('country.cold') : tr('country.mild')} · {Math.round(pop / c.area)} {tr('country.dens')}</b></div>
      <div>
        <span className={`tag ${s.detected ? 'warn' : 'ok'}`}>{s.detected ? tr('country.detected') : tr('country.undetected')}</span>
        {s.airClosed && <span className="tag bad">✈ {tr('country.closed')}</span>}
        {s.seaClosed && <span className="tag bad">⚓ {tr('country.closed')}</span>}
        {s.landClosed && <span className="tag bad">🛂 {tr('country.closed')}</span>}
        {s.measures > 0.05 && <span className="tag warn">🛡 {hasIntel(g) ? Math.round(s.measures * 100) + '%' : s.measures > 0.6 ? '▲▲' : s.measures > 0.25 ? '▲' : '·'}</span>}
      </div>
    </div>
  );
}

function WorldSheet({ g, onClose, lvText, prog, info }: { g: GameState; onClose: () => void; lvText: string; prog: number; info: string }) {
  const { tr, lang } = useTr();
  const t = g.totals;
  const rows: [string, string][] = [
    [tr('hud.healthy'), fmt(t.s, lang)], [tr('hud.infected'), fmt(t.i, lang)], [tr('hud.dead'), fmt(t.d, lang)],
    [tr('world.countries'), `${t.infectedCountries}/${W.n}`], [tr('world.detected'), `${t.detectedCountries}/${W.n}`],
    [tr('world.awareness'), hasIntel(g) ? Math.round(g.awareness * 100) + '%' : '~' + Math.round(g.awareness * 10) * 10 + '%'],
    [tr('hud.cure'), g.cure.started ? (hasIntel(g) ? g.cure.progress.toFixed(1) + '%' : '~' + Math.round(g.cure.progress / 10) * 10 + '%') : tr('hud.cureNo')],
    [tr('world.rate'), g.cure.started && hasIntel(g) ? g.cure.rate.toFixed(2) + '%/d · ' + (g.cure.rate > 0 ? '~' + Math.ceil((100 - g.cure.progress) / g.cure.rate) + 'd' : '∞') : '?'],
    [tr('world.dnaTotal'), String(g.upgrades.length)],
  ];
  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <Fit maxVh={78}>
          <h2>🌍 {tr('world.title')} · {g.name} <small style={{ opacity: 0.6, fontSize: 14 }}>({info})</small></h2>
          {lvText && <div className="kv"><span>🎯 {lvText}</span><b>{Math.round(prog * 100)}%</b></div>}
          {rows.map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b>{v}</b></div>)}
          <Chart g={g} />
          <div style={{ marginTop: 12, textAlign: 'right' }}><button className="silver small" onClick={onClose}>{tr('up.close')}</button></div>
        </Fit>
      </div>
    </div>
  );
}

export function Chart({ g }: { g: GameState }) {
  const h = g.history;
  if (h.length < 2) return <div className="chart" />;
  const maxT = h[h.length - 1].t;
  const P = (key: 'i' | 'd' | 'cure', max: number) => h.map((p) => `${(p.t / maxT) * 300},${58 - (Math.min(max, p[key]) / max) * 54}`).join(' ');
  return (
    <svg className="chart" viewBox="0 0 300 60" preserveAspectRatio="none">
      <polyline points={P('i', W.totalPop)} fill="none" stroke="#ff2a46" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      <polyline points={P('d', W.totalPop)} fill="none" stroke="#fff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      <polyline points={P('cure', 100)} fill="none" stroke="#4cc3ff" strokeWidth="1.6" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function EndScreen({ g, onView }: { g: GameState; onView: () => void }) {
  const { tr, lang } = useTr();
  const goScreen = useStore((s) => s.go);
  const startSetup = useStore((s) => s.startSetup);
  const best = useStore((s) => s.best);
  const newRecord = useStore((s) => s.newRecord);
  const earned = useStore((s) => s.earnedStars);
  const won = g.status === 'won';
  const lv = g.level ? levelById(g.level) : null;
  const next = lv ? levelById(lv.id + 1) : null;
  const text = won
    ? lv && lv.objective.kind !== 'extinction' ? tr('end.objText', { name: g.name, days: g.tick }) : tr('end.winText', { name: g.name, days: g.tick })
    : g.reason === 'cure' ? tr('end.cureText', { name: g.name }) : tr('end.extinctText', { name: g.name });
  const play = (level: number) => {
    const L = levelById(level);
    startSetup(L ? { level, name: g.name, difficulty: L.difficulty, autoCollect: g.autoCollect, pathogen: L.type } : { level: 0, name: g.name, difficulty: g.difficulty, autoCollect: g.autoCollect, pathogen: g.pathogen as PathogenType }, L ? 'name' : 'type');
  };
  return (
    <div className="modal">
      <div className="sheet endcard" style={{ width: 'min(620px, 94vw)' }}>
        <Fit maxVh={80}>
        <h1 className={won ? 'win' : 'lose'}>{won ? tr('end.win') : tr('end.lose')}</h1>
        <p>{text}</p>
        {won && lv && <div className="stars">{'★'.repeat(earned)}<span style={{ opacity: 0.25 }}>{'★'.repeat(3 - earned)}</span></div>}
        <div className="grid">
          <span>{tr('end.days')}: <b>{g.tick}</b></span><span>{tr('end.countries')}: <b>{g.totals.infectedCountries}</b></span>
          <span>{tr('end.dead')}: <b>{fmtShort(g.totals.d, lang)}</b></span><span>{tr('end.infected')}: <b>{fmtShort(g.totals.i, lang)}</b></span>
          <span>{tr('end.score')}: <b>{fmt(g.score, lang)}</b> {newRecord && <b style={{ color: '#ffd54a' }}>· {tr('end.newBest')}</b>}</span>
          <span>{tr('end.best')}: <b>{fmt(best[0]?.score ?? g.score, lang)}</b></span>
        </div>
        <Chart g={g} />
        <div className="btns">
          {won && next && <button className="silver small" onClick={() => play(next.id)}>{tr('end.next')}</button>}
          <button className="silver small" onClick={() => play(lv ? lv.id : 0)}>{lv ? tr('end.retry') : tr('end.again')}</button>
          {lv && <button className="silver small blue" onClick={() => goScreen('levels')}>{tr('end.levels')}</button>}
          <button className="silver small blue" onClick={onView}>{tr('end.view')}</button>
          <button className="silver small" onClick={() => goScreen('menu')}>{tr('hud.menu')}</button>
        </div>
        </Fit>
      </div>
    </div>
  );
}
