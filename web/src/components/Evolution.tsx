import { useEffect, useMemo, useRef, useState } from 'react';
import { DEVOLVE_REFUND, canBuy, canDevolve, costOf, excludedBy, missingRequirements, visibility } from '../game/engine';
import { PATHOGENS, type PathogenType } from '../game/levels';
import type { Effects, GameState, UpgradeCat } from '../game/types';
import { UPGRADES, UPGRADE_BY_ID } from '../game/upgrades';
import { fmt, fmtShort } from '../i18n';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import { TRAIT_LABEL, geneHint } from '../game/traits';
import { FAMILY_LABEL, familyOf, forkSiblings, isVisibleGene } from '../game/families';
import { useTr } from '../useTr';

export const ICONS: Record<string, string> = {
  surfaces: '🧴', tourism: '🧳', sewage: '🚽', cargo: '📦', transplant: '🏥', bats: '🦇', pets: '🐕', migrants: '🚶',
  headache: '🤕', sweating: '💦', insomnia: '🥱', rash: '🔴', highfever: '🔥', vomiting: '🤮', anemia: '🩹', ulcers: '🕳️', abscesses: '🟠', inflammation: '🌋', paralysis: '🦽', seizures: '⚡', delirium: '🌀', cardiac: '💔', cysts: '🫧', bloodthirst: '🧛', collapse: '🕳️',
  arid1: '🌵', arid2: '🏜️', adapt: '🦎', antibiotic: '💊', sabotage: '🧨', dodge: '🎯', hide: '🫥', quarantine: '🚧', smuggle: '🚪', airfilter: '🛩️', fastmut: '⏩',
  trojan1: '✈️', trojan2: '🛫', trojan3: '🛩️', roamers1: '🧳', roamers2: '🎫', breach: '🧠', aggression: '😠', hallucinations: '🌀', psychosis: '🤪', brainhemorrhage: '🩸', control: '🎛️', transcend: '👁️',
  horde1: '🧟', horde2: '🧟‍♂️', horde3: '📣', speed1: '🏃', speed2: '🦵', reanim1: '⚰️', reanim2: '🧬', reanim3: '🧠', decay1: '⏳', decay2: '🧪', mummify: '🏺', fluids: '🩸', bite: '🦷',
  colonies: '🛖', education: '🎓', cohesion: '🤝', migration: '🚶', travel: '🐒', logistics: '📦', seafaring: '⛵', pathfinders: '🧭', neurogenesis: '🧠', warpaint: '🎨', covert: '🕵️', primal: '🦍',
  therian: '🦇', wing1: '🪽', wing2: '💨', rage: '🩸', adrenal: '⚡', infiltration: '🌑', fury: '😈', lair: '🏚️', healing: '💞', ritual: '🕯️', nightwraith: '👻', bloodline: '🧛',
  meteor: '☄️', geode: '💎', shower: '🌠', armageddon: '🌋', align: '🔷', bonding: '⚛️', amplify: '📡', shatter: '💥', bloom: '🌸', hydrophobic: '💧', solute: '🧂', lattice: '🔹', lattice2: '🔷',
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
const hashStr = (t: string) => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };

export interface Hive {
  items: ReturnType<typeof UPGRADES.filter>;
  pos: Map<string, { x: number; y: number }>;
  ghosts: { x: number; y: number }[];
  depth: Map<string, number>;
  famMax: Map<string, number>;
  Wu: number;
  Hu: number;
}

export function hiveLayout(cat: UpgradeCat, pathogen = ''): Hive {
  const items = UPGRADES.filter((u) => u.cat === cat && (!u.only || u.only === pathogen));
  const ids = new Set(items.map((u) => u.id));
  const fams = new Map<string, typeof items>();
  for (const u of items) { const f = familyOf(u.id); if (!fams.has(f)) fams.set(f, []); fams.get(f)!.push(u); }

  // 1) racimo compacto dentro de cada familia
  const local = new Map<string, Map<string, [number, number]>>();
  const depth = new Map<string, number>();
  for (const [f, mem] of fams) {
    const cells = new Map<string, [number, number]>();
    const taken = new Set<string>();
    for (const u of mem) {
      const parents = u.requires.filter((r) => ids.has(r) && familyOf(r) === f && cells.has(r));
      depth.set(u.id, parents.length ? 1 + Math.max(...parents.map((p) => depth.get(p)!)) : 1);
      let best: [number, number] = [0, 0];
      if (taken.size > 0) {
        const placed = [...cells.values()];
        const cx = placed.reduce((s, c) => s + ux(c[0]), 0) / placed.length, cy = placed.reduce((s, c) => s + uy(c[0], c[1]), 0) / placed.length;
        const base = parents.length ? parents.map((p) => cells.get(p)!) : placed;
        let bs = Infinity;
        for (const [c, r] of base) for (const [nc, nr] of nb(c, r)) {
          if (taken.has(key(nc, nr))) continue;
          const sc = Math.hypot(ux(nc) - cx, uy(nc, nr) - cy) + (parents.length ? 0 : 0.3);
          if (sc < bs - 1e-9 || (Math.abs(sc - bs) < 1e-9 && (nr < best[1] || (nr === best[1] && nc < best[0])))) { bs = sc; best = [nc, nr]; }
        }
      }
      cells.set(u.id, best); taken.add(key(best[0], best[1]));
    }
    local.set(f, cells);
  }

  // 2) reparto de racimos por el tablero (mayor a menor, con 1 celda de separacion)
  const order = [...fams.keys()].sort((a, b) => fams.get(b)!.length - fams.get(a)!.length || a.localeCompare(b));
  const rels = new Map<string, { rel: [string, number, number][]; w: number; h: number }>();
  for (const f of order) {
    const arr = [...local.get(f)!.entries()];
    const minC = Math.min(...arr.map((e) => e[1][0])), minR = Math.min(...arr.map((e) => e[1][1]));
    const dc0 = minC & 1 ? minC - 1 : minC; // el desplazamiento de columnas debe ser par para conservar la rejilla
    const rel = arr.map(([id, [c, r]]) => [id, c - dc0, r - minR] as [string, number, number]);
    rels.set(f, { rel, w: Math.max(...rel.map((e) => e[1])) + 1, h: Math.max(...rel.map((e) => e[2])) + 1 });
  }
  // columnas de racimos: la que mas se acerque a un tablero ancho (~2.7:1) segun el tamano medio de los racimos
  const avgW = order.reduce((s2, f) => s2 + rels.get(f)!.w, 0) / order.length + 1;
  const avgH = order.reduce((s2, f) => s2 + rels.get(f)!.h, 0) / order.length + 1;
  let gcols = 1, bestErr = Infinity;
  for (let g2 = 1; g2 <= order.length; g2++) {
    const asp = (g2 * avgW * 0.75) / (Math.ceil(order.length / g2) * avgH * 0.866);
    const err = Math.abs(Math.log(asp / 2.7));
    if (err < bestErr) { bestErr = err; gcols = g2; }
  }
  const grows = Math.ceil(order.length / gcols);
  const colsT = Math.round(gcols * avgW), rowsT = Math.round(grows * avgH);
  const occ = new Map<string, string>(); // celda -> familia
  const at = new Map<string, [number, number]>();
  order.forEach((f, idx) => {
    const { rel, w, h } = rels.get(f)!;
    const gx = idx % gcols, gy = Math.floor(idx / gcols);
    const jitter = (hashStr(f) % 3) - 1;
    const ax = ((gx + 0.5) / gcols) * colsT + jitter * 0.5, ay = ((gy + 0.5) / grows) * rowsT + (gx % 2 ? 0.7 : -0.4);
    let best: [number, number] | null = null, bd = Infinity;
    for (let R = 1; R < rowsT + 8; R++) for (let C = 2; C < colsT + 8; C += 2) {
      let ok = true;
      for (const [, rc, rr] of rel) {
        const cc = C + rc, r2 = R + rr;
        if (occ.has(key(cc, r2))) { ok = false; break; }
        for (const [nc, nr] of nb(cc, r2)) { const o = occ.get(key(nc, nr)); if (o && o !== f) { ok = false; break; } }
        if (!ok) break;
      }
      if (!ok) continue;
      const d = Math.hypot(ux(C + w / 2) - ux(ax), uy(C, R + h / 2) - uy(0, ay)) + R * 0.001;
      if (d < bd) { bd = d; best = [C, R]; }
    }
    const [C, R] = best ?? [2, 1];
    for (const [id, rc, rr] of rel) { at.set(id, [C + rc, R + rr]); occ.set(key(C + rc, R + rr), f); }
  });

  // 3) ranuras vacias de un anillo alrededor de cada racimo + recorte del tablero
  const ghostSet = new Set<string>();
  for (const k of occ.keys()) {
    const [c, r] = k.split(',').map(Number);
    for (const [nc, nr] of nb(c, r)) if (!occ.has(key(nc, nr)) && nc >= 0 && nr >= 0) ghostSet.add(key(nc, nr));
  }
  const all = [...at.values(), ...[...ghostSet].map((k) => k.split(',').map(Number) as [number, number])];
  let minC = Math.min(...all.map((x) => x[0])); const minR = Math.min(...all.map((x) => x[1]));
  if (minC & 1) minC -= 1;
  const maxC = Math.max(...all.map((x) => x[0])), maxR = Math.max(...all.map((x) => x[1]));
  const cols = maxC - minC + 1, rows = maxR - minR + 1;
  const Wu = (cols - 1) * 0.75 + 1;
  const Hu = (rows + 0.5) * 0.866;
  const toPos = (c: number, r: number) => ({ x: (c - minC) * 0.75 + 0.5, y: (r - minR + ((c - minC) & 1 ? 0.5 : 0) + 0.5) * 0.866 });
  const pos = new Map<string, { x: number; y: number }>();
  for (const [id, [c, r]] of at) pos.set(id, toPos(c, r));
  const ghosts = [...ghostSet].map((k) => { const [c, r] = k.split(',').map(Number); return toPos(c, r); });
  const famMax = new Map<string, number>();
  for (const u of items) { const f = familyOf(u.id); famMax.set(f, Math.max(famMax.get(f) ?? 1, depth.get(u.id) ?? 1)); }
  return { items, pos, ghosts, depth, famMax, Wu, Hu };
}

const FX_LABEL: Record<keyof Effects, [string, number]> = {
  infectivity: ['stat.infectivity', 100], air: ['stat.air', 1], sea: ['stat.sea', 1], land: ['stat.land', 1], severity: ['stat.severity', 1],
  lethality: ['stat.lethality', 1000], heatRes: ['stat.heatRes', 100], coldRes: ['stat.coldRes', 100], drugRes: ['stat.drugRes', 100], antiCure: ['stat.antiCure', 100], stealth: ['stat.stealth', 100],
  airborne: ['stat.airborne', 100], water: ['stat.water', 100], vector: ['stat.vector', 100], animal: ['stat.animal', 100], crowd: ['stat.crowd', 100], medical: ['stat.medical', 100],
  aridRes: ['stat.aridRes', 100], evade: ['stat.evade', 100], smuggle: ['stat.smuggle', 100], mutRate: ['stat.mutRate', 100],
  abilPower: ['stat.abilPower', 100], abilCd: ['stat.abilCd', 1], revive: ['stat.revive', 100], structDna: ['stat.structDna', 100], structBoost: ['stat.structBoost', 100],
};

export function Evolution({ g }: { g: GameState }) {
  const { tr, lang } = useTr();
  const toggle = useStore((s) => s.toggleUpgrades);
  const buyUpgrade = useStore((s) => s.buyUpgrade);
  const devolveUpgrade = useStore((s) => s.devolveUpgrade);
  const areaRef = useRef<HTMLDivElement>(null);
  const prevVis = useRef<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>('transmission');
  const [sel, setSel] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ id: string; kind: 'ok' | 'no' } | null>(null);
  const tryBuy = (id: string) => {
    const ok = canBuy(g, id);
    if (ok) buyUpgrade(id);
    setFlash({ id, kind: ok ? 'ok' : 'no' });
    setTimeout(() => setFlash(null), 650);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && sel) tryBuy(sel); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, g.points, g.upgrades.length]);
  const lay = useMemo(() => (tab === 'disease' ? null : hiveLayout(tab, g.pathogen)), [tab, g.pathogen]);
  const visible = useMemo(() => new Set((lay?.items ?? []).filter((u) => isVisibleGene(g.upgrades, u.requires, u.id)).map((u) => u.id)), [lay, g.upgrades]);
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
  // al aparecer genes nuevos, la vista se desplaza suavemente hasta ellos
  useEffect(() => {
    const fresh = [...visible].filter((id) => !prevVis.current.has(id));
    if (prevVis.current.size > 0 && fresh.length) areaRef.current?.querySelector(`[data-gid="${fresh[0]}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    prevVis.current = visible;
  }, [visible]);
  useEffect(() => { prevVis.current = new Set(); }, [tab]);
  const pan = useRef<{ x: number; y: number; sl: number; st: number; on: boolean } | null>(null);
  const startPan = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; const el = areaRef.current!; pan.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop, on: true }; };
  const movePan = (e: React.PointerEvent) => { const p = pan.current; if (!p?.on) return; const el = areaRef.current!; el.scrollLeft = p.sl - (e.clientX - p.x); el.scrollTop = p.st - (e.clientY - p.y); };
  const endPan = () => { if (pan.current) pan.current.on = false; };
  const isSpecial = !!PATHOGENS[g.pathogen as PathogenType]?.special;
  const TABS: Tab[] = isSpecial ? ['disease', 'transmission', 'symptom', 'ability', 'special'] : ['disease', 'transmission', 'symptom', 'ability'];
  const up = sel ? UPGRADE_BY_ID.get(sel) : null;
  const vis = visibility(g);
  const meters: [string, number, string][] = [
    [tr('stat.infectivity'), Math.min(1, (g.stats.infectivity - 0.08) / 0.45), '#ff3c8e'],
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
          <div className="evo-area" ref={areaRef} onPointerDown={startPan} onPointerMove={movePan} onPointerUp={endPan} onPointerLeave={endPan}>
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
            {up ? (
              <>
                <h3>{up.name[lang]}</h3>
                <p>{up.desc[lang]}</p>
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
                    {canDevolve(g, up.id)
                      ? <button className="silver buy" onClick={() => devolveUpgrade(up.id)}>↩ {tr('up.devolve')} (+{Math.round((g.spent?.[up.id] ?? 0) * DEVOLVE_REFUND)} 🧬)</button>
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
                <p style={{ opacity: 0.75, marginTop: 10 }}>{tr('up.genes')}: {Math.round((g.upgrades.length / UPGRADES.filter((x) => !x.only || x.only === g.pathogen).length) * 100)} %</p>
              </>
            )}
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
