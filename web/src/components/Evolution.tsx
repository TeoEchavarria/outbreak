import { useEffect, useMemo, useState } from 'react';
import { canBuy, costOf, missingRequirements, visibility } from '../game/engine';
import { PATHOGENS, type PathogenType } from '../game/levels';
import type { Effects, GameState, UpgradeCat } from '../game/types';
import { UPGRADES, UPGRADE_BY_ID } from '../game/upgrades';
import { fmt, fmtShort } from '../i18n';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import { CHANNEL_HINT } from '../game/traits';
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

/** Colmena de hexagonos (flat-top, columnas impares desplazadas): los genes quedan pegados a su prerrequisito. */
const nb = (c: number, r: number): [number, number][] => {
  const odd = c & 1;
  return [[c, r - 1], [c, r + 1], [c - 1, r - (odd ? 0 : 1)], [c - 1, r + (odd ? 1 : 0)], [c + 1, r - (odd ? 0 : 1)], [c + 1, r + (odd ? 1 : 0)]];
};
const key = (c: number, r: number) => c + ',' + r;

export function hiveLayout(cat: UpgradeCat, pathogen = '') {
  const items = UPGRADES.filter((u) => u.cat === cat && (!u.only || u.only === pathogen));
  const same = (u: (typeof items)[number]) => u.requires.filter((r) => UPGRADE_BY_ID.get(r)?.cat === cat);
  const cell = new Map<string, string>();
  const at = new Map<string, [number, number]>();
  const put = (id: string, c: number, r: number) => { cell.set(key(c, r), id); at.set(id, [c, r]); };
  let col = 0;
  for (const u of items) if (same(u).length === 0) { put(u.id, col, 0); col += 2; }
  for (const u of items) {
    const ps = same(u);
    if (ps.length === 0) continue;
    const pc = ps.map((p) => at.get(p)!);
    const avgC = pc.reduce((s, x) => s + x[0], 0) / pc.length;
    const minR = Math.min(...pc.map((x) => x[1]));
    let best: [number, number] | null = null, bs = Infinity;
    // anillos crecientes alrededor de los padres
    let frontier = pc.map((x) => x), seen = new Set(pc.map((x) => key(x[0], x[1])));
    for (let ring = 0; ring < 8 && !best; ring++) {
      const nextF: [number, number][] = [];
      for (const [c, r] of frontier) for (const [nc, nr] of nb(c, r)) {
        const k = key(nc, nr);
        if (seen.has(k) || nc < 0 || nr < 0) continue;
        seen.add(k); nextF.push([nc, nr]);
        if (cell.has(k)) continue;
        const d = pc.reduce((s, x) => s + Math.abs(x[0] - nc) + Math.abs(x[1] - nr), 0);
        const sc = (nr - minR) * 1.1 + Math.abs(nc - avgC) * 0.7 + d * 0.15 + ring * 2;
        if (sc < bs) { bs = sc; best = [nc, nr]; }
      }
      frontier = nextF;
    }
    put(u.id, best![0], best![1]);
  }
  const cols = Math.max(...[...at.values()].map((x) => x[0])) + 1;
  const rows = Math.max(...[...at.values()].map((x) => x[1])) + 1;
  const Wu = (cols - 1) * 0.75 + 1;
  const Hu = (rows + 0.5) * 0.866;
  const pos = new Map<string, { x: number; y: number }>();
  for (const [id, [c, r]] of at) pos.set(id, { x: c * 0.75 + 0.5, y: (r + (c & 1 ? 0.5 : 0) + 0.5) * 0.866 });
  return { items, pos, Wu, Hu };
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
          <div className="evo-area">
            <div className="hive" style={{ aspectRatio: `${lay!.Wu} / ${lay!.Hu}` }}>
              <svg className="links" viewBox={`0 0 ${lay!.Wu} ${lay!.Hu}`} preserveAspectRatio="none">
                {lay!.items.flatMap((u) => u.requires.filter((r) => lay!.pos.has(r)).map((r) => {
                  const a = lay!.pos.get(r)!, b = lay!.pos.get(u.id)!;
                  return <line key={u.id + r} x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" />;
                }))}
              </svg>
              {lay!.items.map((u) => {
                const p = lay!.pos.get(u.id)!;
                const owned = g.upgrades.includes(u.id);
                const locked = !owned && missingRequirements(g, u.id).length > 0;
                const afford = canBuy(g, u.id);
                const cls = owned ? 'owned' : locked ? 'locked' : afford ? 'afford' : 'avail';
                return (
                  <button key={u.id} className={`hexb ${cls} ${sel === u.id ? 'sel' : ''} ${flash?.id === u.id ? 'f-' + flash.kind : ''}`}
                    style={{ left: (p.x / lay!.Wu) * 100 + '%', top: (p.y / lay!.Hu) * 100 + '%', width: (0.985 / lay!.Wu) * 100 + '%' }}
                    onClick={() => setSel(u.id)} onDoubleClick={() => { setSel(u.id); if (!g.upgrades.includes(u.id)) tryBuy(u.id); }} aria-label={u.name[lang]} title={u.name[lang]}>
                    <svg className="hx" viewBox="0 0 100 86.6"><polygon points="26,3 74,3 96,43.3 74,83.6 26,83.6 4,43.3" /></svg>
                    <span className="face"><span className="ic">{ICONS[u.id] ?? '●'}</span></span>
                    {!owned && <span className="cost">🧬{costOf(g, u.id)}</span>}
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
                  const hint = (Object.keys(up.fx) as (keyof Effects)[]).filter((k) => CHANNEL_HINT[k]).map((k) => CHANNEL_HINT[k][lang]);
                  return hint.length ? <div className="need" style={{ color: '#ffd9a0' }}>🎯 {tr('up.best')}: {hint.join(' · ')}</div> : null;
                })()}
                {g.upgrades.includes(up.id) ? <p style={{ color: '#8dffa8', fontWeight: 700 }}>✔ {tr('up.owned')}</p> : (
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
