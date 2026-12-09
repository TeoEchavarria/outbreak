import { diagnose } from '../game/diagnosis';
import { inheritAllowed } from '../game/modes';
import { useEffect, useMemo, useRef, useState } from 'react';
import Fit from './Fit';
import { involveCost } from '../game/balance';
import { DEVOLVE_REFUND, canBuy, canDevolve, canInvolve, costOf, excludedBy, missingRequirements, visibility } from '../game/engine';
import { PATHOGENS, type PathogenType } from '../game/levels';
import type { Effects, GameState, UpgradeCat } from '../game/types';
import { BASE_STATS, UPGRADES, UPGRADE_BY_ID } from '../game/upgrades';
import { fmt, fmtShort } from '../i18n';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import { TRAIT_LABEL, geneHint } from '../game/traits';
import { FAMILY_LABEL, familyOf, forkSiblings, isVisibleGene } from '../game/families';
import { useTr } from '../useTr';
import * as audio from '../game/audio';

export const ICONS: Record<string, string> = {
  surfaces: '🧴', tourism: '🧳', sewage: '🚽', cargo: '📦', transplant: '🏥', bats: '🦇', pets: '🐕', migrants: '🚶',
  headache: '🤕', sweating: '💦', insomnia: '🥱', rash: '🔴', highfever: '🔥', vomiting: '🤮', anemia: '🩹', ulcers: '🦠', abscesses: '🟠', inflammation: '🌋', paralysis: '🦽', seizures: '⚡', delirium: '🌀', cardiac: '💔', cysts: '🫧', bloodthirst: '🧛', collapse: '💥',
  arid1: '🌵', arid2: '🏜️', adapt: '🦎', antibiotic: '💊', sabotage: '🧨', dodge: '🎯', hide: '🫥', quarantine: '🚧', smuggle: '🚪', airfilter: '🛩️', fastmut: '⏩',
  trojan1: '✈️', trojan2: '🛫', trojan3: '🛩️', roamers1: '🧳', roamers2: '🎫', breach: '🧠', aggression: '😠', hallucinations: '🌀', psychosis: '🤪', brainhemorrhage: '🩸', control: '🎛️', transcend: '👁️',
  horde1: '🧟', horde2: '🧟‍♂️', horde3: '📣', speed1: '🏃', speed2: '🦵', reanim1: '⚰️', reanim2: '🧬', reanim3: '🧠', decay1: '⏳', decay2: '🧪', mummify: '🏺', fluids: '🩸', bite: '🦷',
  colonies: '🛖', education: '🎓', cohesion: '🤝', migration: '🚶', travel: '🐒', logistics: '📦', seafaring: '⛵', pathfinders: '🧭', neurogenesis: '🧠', warpaint: '🎨', covert: '🕵️', primal: '🦍',
  therian: '🦇', wing1: '🪽', wing2: '💨', rage: '🩸', adrenal: '⚡', infiltration: '🌑', fury: '😈', lair: '🏚️', healing: '💞', ritual: '🕯️', nightwraith: '👻', bloodline: '🧛',
  meteor: '☄️', geode: '💎', shower: '🌠', armageddon: '🌋', align: '🔷', bonding: '⚛️', amplify: '📡', shatter: '💥', bloom: '🌸', hydrophobic: '💧', solute: '🧂', lattice: '🔹', lattice2: '🔷',
  metabolic: '⚡', catalytic: '⚗️', ionised: '🧬',
  contact: '🤝', air1: '🌬️', air2: '💨', water1: '💧', water2: '🍽️', blood: '🩸', insects: '🦟', birds: '🐦', rodents: '🐀', livestock: '🐄', events: '🎉',
  cough: '😷', sneeze: '🤧', fever: '🌡️', nausea: '🤢', diarrhea: '💩', pneumonia: '🫁', lungfail: '🫁', hemorrhage: '🩸', organfail: '🫀', immunodef: '🛡️',
  necrosis: '☠️', coma: '😴', neuro: '🧠',
  heat1: '🔥', heat2: '🏜️', cold1: '❄️', cold2: '🧊', drug1: '💊', drug2: '💉', drug3: '🧪', genetic1: '🧬', genetic2: '🧬', genetic3: '🧬', stealth1: '🕶️', stealth2: '🌫️', mutation: '🔀',
};

type Tab = 'disease' | 'transmission' | 'symptom' | 'ability' | 'special';

/** Colmena en grupos: cada familia de genes forma un racimo compacto de hexagonos pegados; los racimos se reparten por el tablero. */
const nb = (c: number, r: number): [number, number][] => {
  const odd = c & 1;
  return [[c, r - 1], [c, r + 1], [c - 1, r - (odd ? 0 : 1)], [c - 1, r + (odd ? 1 : 0)], [c + 1, r - (odd ? 0 : 1)], [c + 1, r + (odd ? 1 : 0)]];
};
const key = (c: number, r: number) => c + ',' + r;
const ux = (c: number) => c * 0.75;
const uy = (c: number, r: number) => (r + (c & 1 ? 0.5 : 0)) * 0.866;

/** Contagio total: base + canales de transmision (agua, vectores, animales, multitudes, medico, aire seco). */
const contagionOf = (s: Effects) => s.infectivity + s.water + s.vector + s.animal + s.crowd + s.medical + s.airborne;
const MAX_CONTAGION = UPGRADES.filter((u) => !u.only).reduce((sum, u) => sum + (u.fx.infectivity ?? 0) + (u.fx.water ?? 0) + (u.fx.vector ?? 0) + (u.fx.animal ?? 0) + (u.fx.crowd ?? 0) + (u.fx.medical ?? 0) + (u.fx.airborne ?? 0), 0);

export interface Hive {
  items: ReturnType<typeof UPGRADES.filter>;
  pos: Map<string, { x: number; y: number }>;
  ghosts: { x: number; y: number }[];
  depth: Map<string, number>;
  famMax: Map<string, number>;
  Wu: number;
  Hu: number;
}

export function hiveLayout(cat: UpgradeCat, pathogen = '', aspect = 2.4): Hive {
  const items = UPGRADES.filter((u) => (u.cat === cat || (cat === 'ability' && u.cat === 'special')) && (!u.only || u.only === pathogen) && inheritAllowed(pathogen, u.id, u.cat === 'ability' && !u.only));
  const ids = new Set(items.map((u) => u.id));
  const famOrder = new Map<string, number>();
  const count = new Map<string, number>();
  for (const u of items) count.set(familyOf(u.id), (count.get(familyOf(u.id)) ?? 0) + 1);
  [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b)).forEach((f, i) => famOrder.set(f, i));
  // familia por familia (las mayores primero), respetando el orden de dependencias
  const order = [...items].sort((a, b) => famOrder.get(familyOf(a.id))! - famOrder.get(familyOf(b.id))! || items.indexOf(a) - items.indexOf(b));

  const wy = Math.max(1, aspect / 1.35); // penaliza crecer en vertical para que la masa salga ancha, como el area
  const occ = new Map<string, string>();
  const at = new Map<string, [number, number]>();
  const famCells = new Map<string, [number, number][]>();
  const place = (id: string, c: number, r: number) => { occ.set(key(c, r), id); at.set(id, [c, r]); const f = familyOf(id); famCells.set(f, [...(famCells.get(f) ?? []), [c, r]]); };
  // familias relacionadas: solo se tocan las que comparten dependencias reales; el resto queda separado por un hueco
  const rel = new Set<string>();
  for (const u of items) for (const r of u.requires) if (ids.has(r) && familyOf(r) !== familyOf(u.id)) { rel.add(familyOf(u.id) + '|' + familyOf(r)); rel.add(familyOf(r) + '|' + familyOf(u.id)); }
  const related = (a: string, b: string) => a === b || rel.has(a + '|' + b);
  for (const u of order) {
    const f = familyOf(u.id);
    const parents = u.requires.filter((r) => at.has(r));
    if (at.size === 0) { place(u.id, 0, 0); continue; }
    const kin = [...at.entries()].filter(([id]) => related(f, familyOf(id))).map(([, p]) => p);
    const placed = [...at.values()];
    const grp = kin.length ? kin : placed;
    const cx = grp.reduce((s, x) => s + ux(x[0]), 0) / grp.length, cy = grp.reduce((s, x) => s + uy(x[0], x[1]), 0) / grp.length;
    const fam = famCells.get(f);
    const fx = fam ? fam.reduce((s, x) => s + ux(x[0]), 0) / fam.length : cx, fy = fam ? fam.reduce((s, x) => s + uy(x[0], x[1]), 0) / fam.length : cy;
    const base = parents.length ? parents.map((p) => at.get(p)!) : fam ?? (kin.length ? kin : placed);
    let best: [number, number] | null = null, bs = Infinity;
    let frontier = base.slice(); const seen = new Set(base.map((x) => key(x[0], x[1])));
    for (let ring = 0; ring < 8 && (!best || bs >= 50); ring++) {
      const nextF: [number, number][] = [];
      for (const [c, r] of frontier) for (const [nc, nr] of nb(c, r)) {
        const k = key(nc, nr);
        if (seen.has(k)) continue;
        seen.add(k); nextF.push([nc, nr]);
        if (occ.has(k)) continue;
        const around = nb(nc, nr).map(([a2, b2]) => occ.get(key(a2, b2))).filter((x): x is string => !!x);
        const unrelated = around.filter((id) => !related(f, familyOf(id))).length;
        const sc = Math.hypot(ux(nc) - cx, (uy(nc, nr) - cy) * wy) + 0.6 * Math.hypot(ux(nc) - fx, uy(nc, nr) - fy) - 0.4 * (around.length - unrelated) + 50 * unrelated + ring * 1.5;
        if (sc < bs - 1e-9 || (Math.abs(sc - bs) < 1e-9 && best && (nr < best[1] || (nr === best[1] && nc < best[0])))) { bs = sc; best = [nc, nr]; }
      }
      frontier = nextF;
    }
    const [c, r] = best ?? [0, 0];
    place(u.id, c, r);
  }
  // profundidad dentro de la familia (el camino mas corto entre los padres alternativos)
  const depth = new Map<string, number>();
  for (const u of items) {
    const ps = u.requires.filter((r) => ids.has(r) && familyOf(r) === familyOf(u.id) && depth.has(r));
    depth.set(u.id, ps.length ? 1 + Math.min(...ps.map((p) => depth.get(p)!)) : 1);
  }
  // ranuras vacias alrededor y recorte del tablero a los genes
  const ghostSet = new Set<string>();
  for (const k of occ.keys()) {
    const [c, r] = k.split(',').map(Number);
    for (const [nc, nr] of nb(c, r)) if (!occ.has(key(nc, nr))) ghostSet.add(key(nc, nr));
  }
  const all = [...at.values()];
  let minC = Math.min(...all.map((x) => x[0])); const minR = Math.min(...all.map((x) => x[1]));
  if (minC & 1) minC -= 1;
  const maxC = Math.max(...all.map((x) => x[0])), maxR = Math.max(...all.map((x) => x[1]));
  const cols = maxC - minC + 1, rows = maxR - minR + 1;
  const Wu = (cols - 1) * 0.75 + 1;
  const Hu = (rows + 0.5) * 0.866;
  const toPos = (c: number, r: number) => ({ x: (c - minC) * 0.75 + 0.5, y: (r - minR + ((c - minC) & 1 ? 0.5 : 0) + 0.5) * 0.866 });
  const pos = new Map<string, { x: number; y: number }>();
  for (const [id, [c, r]] of at) pos.set(id, toPos(c, r));
  const ghosts = [...ghostSet].map((k) => k.split(',').map(Number) as [number, number]).filter(([c, r]) => c >= minC && c <= maxC && r >= minR && r <= maxR).map(([c, r]) => toPos(c, r));
  const famMax = new Map<string, number>();
  for (const u of items) { const f = familyOf(u.id); famMax.set(f, Math.max(famMax.get(f) ?? 1, depth.get(u.id) ?? 1)); }
  return { items, pos, ghosts, depth, famMax, Wu, Hu };
}

const FX_LABEL: Record<keyof Effects, [string, number]> = {
  infectivity: ['stat.infectivity', 100], air: ['stat.air', 1], sea: ['stat.sea', 1], land: ['stat.land', 1], severity: ['stat.severity', 1],
  lethality: ['stat.lethality', 1000], heatRes: ['stat.heatRes', 100], coldRes: ['stat.coldRes', 100], drugRes: ['stat.drugRes', 100], antiCure: ['stat.antiCure', 100], stealth: ['stat.stealth', 100],
  airborne: ['stat.airborne', 100], water: ['stat.water', 100], vector: ['stat.vector', 100], animal: ['stat.animal', 100], crowd: ['stat.crowd', 100], medical: ['stat.medical', 100],
  aridRes: ['stat.aridRes', 100], evade: ['stat.evade', 100], smuggle: ['stat.smuggle', 100], mutRate: ['stat.mutRate', 100],
  bubbleBonus: ['stat.bubbleBonus', 1], cureBubble: ['stat.cureBubble', 1], refundBonus: ['stat.refundBonus', 100], abilPower: ['stat.abilPower', 100], abilCd: ['stat.abilCd', 1], revive: ['stat.revive', 100], structDna: ['stat.structDna', 100], structBoost: ['stat.structBoost', 100],
};

export function Evolution({ g }: { g: GameState }) {
  const { tr, lang } = useTr();
  const toggle = useStore((s) => s.toggleUpgrades);
  const buyUpgrade = useStore((s) => s.buyUpgrade);
  const devolveUpgrade = useStore((s) => s.devolveUpgrade);
  const involveUpgrade = useStore((s) => s.involveUpgrade);
  const areaRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<Tab>('transmission');
  const [sel, setSel] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 1000, h: 440 });
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [tab]);
  const [flash, setFlash] = useState<{ id: string; kind: 'ok' | 'no' } | null>(null);
  const tryBuy = (id: string) => {
    const ok = canBuy(g, id);
    if (ok) buyUpgrade(id);
    audio.sfx(ok ? 'buy' : 'error');
    setFlash({ id, kind: ok ? 'ok' : 'no' });
    setTimeout(() => setFlash(null), 650);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && sel) tryBuy(sel); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, g.points, g.upgrades.length]);
  const aspect = Math.round((size.w / Math.max(1, size.h)) * 5) / 5;
  const lay = useMemo(() => (tab === 'disease' ? null : hiveLayout(tab, g.pathogen, aspect)), [tab, g.pathogen, aspect]);
  // el tamano del hexagono se ajusta al area: todo cabe, nunca hay scroll
  const hw = lay ? Math.max(40, Math.min(112, Math.floor(Math.min(size.w / lay.Wu, size.h / lay.Hu) * 0.97))) : 90;
  const visible = useMemo(() => new Set((lay?.items ?? []).filter((u) => g.labReveal || isVisibleGene(g.upgrades, u.requires, u.id)).map((u) => u.id)), [lay, g.upgrades, g.upgrades.length, g.labReveal]);
  // ranuras vacias donde crecera algo: celdas de genes ocultos pegadas a uno visible
  const ghostCells = useMemo(() => {
    if (!lay) return [] as { x: number; y: number }[];
    const out: { x: number; y: number }[] = [];
    for (const u of lay.items) {
      if (visible.has(u.id)) continue;
      const p = lay.pos.get(u.id)!;
      if (lay.items.some((v) => visible.has(v.id) && Math.hypot(lay.pos.get(v.id)!.x - p.x, lay.pos.get(v.id)!.y - p.y) < 0.9)) out.push(p);
    }
    return out;
  }, [lay, visible]);
  const TABS: Tab[] = ['disease', 'transmission', 'symptom', 'ability'];
  const up = sel ? UPGRADE_BY_ID.get(sel) : null;
  const vis = visibility(g);
  const meters: [string, number, string][] = [
    [tr('stat.infectivity'), Math.min(1, Math.max(0, (contagionOf(g.stats) - contagionOf(BASE_STATS)) / MAX_CONTAGION)), '#ff3c8e'],
    [tr('stat.severity'), vis, '#f2c40d'],
    [tr('stat.lethality'), Math.min(1, g.stats.lethality / 0.09), '#e8283c'],
  ];
  const start = W.countries[W.index.get(g.startId) ?? 0];
  const startDate = new Date(g.startDate).toLocaleDateString(lang === 'es' ? 'es-CO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const info = PATHOGENS[g.pathogen as PathogenType];

  return (
    <div className="evo" onClick={(e) => e.stopPropagation()}>
      <div className="evo-tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setSel(null); }}>
            {t === 'disease' ? (lang === 'es' ? 'Enfermedad' : 'Disease') : t === 'special' ? '★ ' + (PATHOGENS[g.pathogen as PathogenType]?.name[lang] ?? tr('up.special')) : tr('up.' + t)}
          </button>
        ))}
        <div className="evo-legend">
          <span><i style={{ background: '#1f9d57' }} />{lang === 'es' ? 'Comprado' : 'Owned'}</span>
          <span><i style={{ background: '#f2b705' }} />{lang === 'es' ? 'Costeable' : 'Affordable'}</span>
          <span><i style={{ background: '#3a3550' }} />{lang === 'es' ? 'Falta ADN' : 'Need DNA'}</span>
        </div>
        <button className="x" onClick={() => toggle(false)} aria-label={tr('up.close')}>✕</button>
      </div>

      {tab === 'disease' ? (
        <>
          <div className="evo-info">
            <h2>{g.name}</h2>
            <dl className="dark card">
              <dt>{lang === 'es' ? 'Tipo' : 'Type'}</dt><dd>{info?.name[lang]}</dd>
              <dt>{lang === 'es' ? 'Lugar de inicio' : 'Start location'}</dt><dd>{start.flag} {lang === 'es' ? start.es : start.name}</dd>
              <dt>{lang === 'es' ? 'Fecha de inicio' : 'Start date'}</dt><dd>{startDate}</dd>
              <dt>{lang === 'es' ? 'Infecciones diarias' : 'Daily infections'}</dt><dd>{fmtShort(g.daily?.inf ?? 0, lang)}</dd>
              <dt>{lang === 'es' ? 'Muertes diarias' : 'Daily deaths'}</dt><dd>{fmtShort(g.daily?.dead ?? 0, lang)}</dd>
            </dl>
          </div>
          <Petri g={g} />
        </>
      ) : (
        <>
          <div className="evo-area" ref={areaRef} style={{ ['--hw' as string]: hw + 'px' } as React.CSSProperties}>
            <div className="hive" style={{ width: `calc(var(--hw) * ${lay!.Wu})`, height: `calc(var(--hw) * ${lay!.Hu})` }}>
              {ghostCells.map((p, i) => (
                <span key={'g' + i} className="ghosthex" style={{ left: `calc(var(--hw) * ${p.x})`, top: `calc(var(--hw) * ${p.y})`, width: 'calc(var(--hw) * 0.985)' }} />
              ))}
              {lay!.items.filter((u) => visible.has(u.id)).map((u) => {
                const p = lay!.pos.get(u.id)!;
                const owned = g.upgrades.includes(u.id);
                const blockedBy = !owned ? excludedBy(g, u.id) : null;
                const locked = !owned && (missingRequirements(g, u.id).length > 0 || !!blockedBy);
                const afford = canBuy(g, u.id);
                const cls = owned ? 'owned' : locked ? 'locked' : afford ? 'afford' : 'avail';
                const f = familyOf(u.id);
                const tier = lay!.famMax.get(f)! >= 2 ? lay!.depth.get(u.id)! : 0;
                const accent = u.only ? PATHOGENS[u.only as PathogenType]?.color : FAMILY_LABEL[f]?.accent;
                const needed = !!sel && missingRequirements(g, sel).includes(u.id);
                return (
                  <button key={u.id} data-gid={u.id} className={`hexb ${cls} ${blockedBy ? 'blocked' : ''} ${sel === u.id ? 'sel' : ''} ${needed ? 'need' : ''} ${flash?.id === u.id ? 'f-' + flash.kind : ''}`}
                    style={{ left: `calc(var(--hw) * ${p.x})`, top: `calc(var(--hw) * ${p.y})`, width: 'calc(var(--hw) * 0.985)', ['--accent' as string]: accent ?? '#c40d38' } as React.CSSProperties}
                    onClick={() => setSel(u.id)} onDoubleClick={() => { setSel(u.id); if (!g.upgrades.includes(u.id)) tryBuy(u.id); }} aria-label={u.name[lang]} title={u.name[lang]}>
                    <span className="hexin">
                      <svg className="hx" viewBox="0 0 100 86.6"><polygon points="26,3 74,3 96,43.3 74,83.6 26,83.6 4,43.3" /></svg>
                      <span className="face"><span className="ic">{ICONS[u.id] ?? '●'}</span></span>
                      {tier > 0 && <span className="tier">{['', 'I', 'II', 'III', 'IV'][Math.min(4, tier)]}</span>}
                      {blockedBy && <span className="lock">⛓</span>}
                      {!owned && !blockedBy && <span className="cost">🧬{costOf(g, u.id)}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="evo-side dark">
            <Fit mode="fill" origin="top left" style={{ alignItems: 'flex-start', justifyContent: 'flex-start' }}>
            {up ? (
              <>
                <h3>{up.name[lang]}</h3>
                <p>{up.desc[lang]}</p>
                {up.cat === 'symptom' && (() => {
                  const dt = up.fx.infectivity ?? 0, dm = up.fx.lethality ?? 0, dn = up.fx.severity ?? 0;
                  const prof = dm >= 0.004 ? 'lethal' : dt > 0 && dn <= 1 ? 'stealth' : dt > 0 && dn > 1 ? 'loud' : 'mixed';
                  return <div className="need" style={{ opacity: 0.9 }}>{g.mutated?.[up.id] ? '✦ ' : ''}<b>{tr('up.prof.' + prof)}</b> · Δτ {+(dt * 1000).toFixed(1)} · Δμ {+(dm * 1000).toFixed(1)} · Δν {+dn.toFixed(1)}</div>;
                })()}
                <div className="fx">
                  {Object.entries(up.fx).map(([k, v]) => {
                    const [lab, mul] = FX_LABEL[k as keyof Effects];
                    return <span key={k} className={v! > 0 ? 'pos' : 'neg'}>{tr(lab)} {v! > 0 ? '+' : ''}{+(v! * mul).toFixed(1)}</span>;
                  })}
                </div>
                {(() => {
                  const h = geneHint(up);
                  const chips = (tags: string[]) => tags.map((t) => <span key={t} className={`chip ${TRAIT_LABEL[t]?.tone ?? ''}`}>{TRAIT_LABEL[t]?.icon} {TRAIT_LABEL[t]?.[lang]}</span>);
                  return (
                    <>
                      {h.best.length > 0 && <div className="hint"><b>🎯 {tr('up.best')}</b><div className="chips left">{chips(h.best)}</div></div>}
                      {h.worst.length > 0 && <div className="hint"><b>⚠ {tr('up.worst')}</b><div className="chips left">{chips(h.worst)}</div></div>}
                    </>
                  );
                })()}
                {(() => {
                  const sib = forkSiblings(up.id).map((x) => UPGRADE_BY_ID.get(x)?.name[lang]).filter(Boolean);
                  const by = !g.upgrades.includes(up.id) ? excludedBy(g, up.id) : null;
                  return (
                    <>
                      {by && <div className="need">⛓ {tr('up.lockedBy')}: {UPGRADE_BY_ID.get(by)?.name[lang]}</div>}
                      {!by && sib.length > 0 && <div className="need" style={{ color: '#ffd9a0' }}>⛓ {tr('up.excludes')}: {sib.join(', ')}</div>}
                    </>
                  );
                })()}
                {g.upgrades.includes(up.id) ? (
                  <>
                    <p style={{ color: '#8dffa8', fontWeight: 700 }}>✔ {tr('up.owned')}</p>
                    {g.mutated?.[up.id]
                      ? <button className="silver buy" disabled={!canInvolve(g, up.id)} title={tr('up.mutated')} onClick={() => involveUpgrade(up.id)}>↩ {tr('up.involve')} (−{involveCost(g.involutions ?? 0)} 🧬)</button>
                      : canDevolve(g, up.id)
                      ? <button className="silver buy" onClick={() => devolveUpgrade(up.id)}>↩ {tr('up.devolve')} (+{Math.round((g.spent?.[up.id] ?? 0) * (DEVOLVE_REFUND + g.stats.refundBonus))} 🧬)</button>
                      : g.spent?.[up.id] !== undefined && <div className="need">{tr('up.devolveNote')}</div>}
                  </>
                ) : (
                  <>
                    <div>🧬 <b>{costOf(g, up.id)}</b></div>
                    <button className="silver buy" disabled={!canBuy(g, up.id)} onClick={() => tryBuy(up.id)}>{tr('up.buy')}</button>
                    <div className="need" style={{ opacity: 0.7 }}>{tr('up.dbl')}</div>
                    {missingRequirements(g, up.id).length > 0 && <div className="need">{tr('up.needs')}: {missingRequirements(g, up.id).map((r) => UPGRADE_BY_ID.get(r)!.name[lang]).join(', ')}</div>}
                    {missingRequirements(g, up.id).length === 0 && g.points < up.cost && <div className="need">{tr('up.noDna', { n: costOf(g, up.id) - g.points })}</div>}
                  </>
                )}
              </>
            ) : (
              <>
                <h3>{tr('up.' + tab)}</h3>
                <p>{tr('up.hint')}</p>
                {(() => { const hs = diagnose(g); return (
                  <div className="diag"><b>🧭 {lang === 'es' ? 'Qué te falta' : 'What you lack'}</b>
                    {hs.length === 0 ? <p>{lang === 'es' ? 'Equilibrado por ahora.' : 'Balanced for now.'}</p> : hs.map((h) => <p key={h.id} className={`sev${h.sev}`}>{h[lang]}</p>)}
                  </div>); })()}
                <p style={{ opacity: 0.75, marginTop: 10 }}>{tr('up.genes')}: {Math.round((g.upgrades.length / UPGRADES.filter((x) => !x.only || x.only === g.pathogen).length) * 100)} %</p>
              </>
            )}
            </Fit>
          </div>
        </>
      )}

      <div className="evo-pause">⏸ {tr('up.paused')}</div>
      <div className="evo-bar dark">
        <div className="dna"><span>🧬 {tr('hud.dna')}</span><b>{g.points}</b></div>
        {meters.map(([label, v, color]) => (
          <div className="meter" key={label}><label>{label}</label><div className="track"><i style={{ width: Math.max(2, v * 100) + '%', background: color }} /></div></div>
        ))}
      </div>
    </div>
  );
}

function Petri({ g }: { g: GameState }) {
  const n = Math.min(70, 10 + g.totals.infectedCountries * 2);
  const dots = useMemo(() => Array.from({ length: 80 }, (_, i) => {
    const a = (i * 2.399963) % (Math.PI * 2), r = Math.sqrt((i + 0.5) / 80) * 44;
    return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a), s: 2 + ((i * 7) % 6) + (i % 11 === 0 ? 5 : 0), d: (i % 7) * 0.4 };
  }), []);
  void fmt;
  return <div className="petri">{dots.slice(0, n).map((d, i) => <i key={i} style={{ left: d.x + '%', top: d.y + '%', width: d.s + '%', height: d.s + '%', animationDelay: d.d + 's' }} />)}</div>;
}
