import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { BASE_COLOR, BORDERS_D, CENTER, MARKER_IDX, SHAPES } from '../game/geo';
import { AIR_HUBS, PORT_HUBS } from '../game/traffic';
import { VB, VIEW, clampView, fit, toScreen, zoomAt } from '../game/view';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import TrafficLayer from './TrafficLayer';

import { LOCKED, countryColor, css, mix } from '../game/colors';

export interface MapProps {
  mode: 'play' | 'pick' | 'backdrop';
  allowed?: string[] | null;
  onPick?: (id: string) => void;
  tint?: boolean; // pantalla de evolucion: mapa rosado con rejilla
}

const RING: Record<string, string> = { infection: '#ffffff', wealth: '#ff3df2', response: '#ffee33' }; // contraste por capa
function MapView({ mode, allowed, onPick, tint }: MapProps) {
  const version = useStore((s) => s.version);
  const game = useStore((s) => s.game);
  const layer = useStore((s) => s.layer);
  const hover = useStore((s) => s.hover);
  const selected = useStore((s) => s.selected);
  const setHover = useStore((s) => s.setHover);
  const select = useStore((s) => s.select);
  const collect = useStore((s) => s.collect);
  const wrap = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState({ k: 1, tx: 0, ty: 0 });
  const [pops, setPops] = useState<{ id: number; x: number; y: number; v: number }[]>([]);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);
  const playing = mode === 'play' && !!game;
  const popTick = useRef(-1);
  useEffect(() => {
    if (!game || !game.pops?.length || popTick.current === game.tick) return;
    popTick.current = game.tick;
    const add = game.pops.map((q) => ({ id: q.id, x: CENTER[q.c][0], y: CENTER[q.c][1], v: q.kind === 'cure' ? -1 : q.value }));
    setPops((p) => [...p, ...add]);
    const ids = add.map((q) => q.id);
    const tm = setTimeout(() => setPops((p) => p.filter((q) => !ids.includes(q.id))), 900);
    return () => clearTimeout(tm);
  }, [game?.tick, game?.pops]); // eslint-disable-line react-hooks/exhaustive-deps
  void version;

  const apply = useCallback((k: number, tx: number, ty: number) => {
    VIEW.k = k; VIEW.tx = tx; VIEW.ty = ty; clampView();
    setCam({ k: VIEW.k, tx: VIEW.tx, ty: VIEW.ty });
  }, []);
  const syncCam = useCallback(() => setCam({ k: VIEW.k, tx: VIEW.tx, ty: VIEW.ty }), []);

  useEffect(() => {
    VIEW.k = 1; VIEW.tx = 0; VIEW.ty = 0;
    const el = wrap.current!;
    const measure = () => { const r = el.getBoundingClientRect(); VIEW.w = r.width; VIEW.h = r.height; clampView(); syncCam(); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, VIEW.k * Math.exp(-e.deltaY * 0.0015));
      syncCam();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { el.removeEventListener('wheel', onWheel); ro.disconnect(); };
  }, [syncCam]);

  const zoomBy = (f: number) => { zoomAt(VIEW.w / 2, VIEW.h / 2, VIEW.k * f); syncCam(); };

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, tx: VIEW.tx, ty: VIEW.ty, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d && e.buttons) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.hypot(dx, dy) > 4) d.moved = true;
      if (d.moved) {
        const { s } = fit();
        apply(VIEW.k, d.tx + dx / s, d.ty + dy / s);
      }
    }
    const t = e.target as SVGElement;
    const i = t.dataset?.i;
    setHover(i !== undefined ? Number(i) : null);
  };
  const onClick = (e: React.MouseEvent) => {
    if (drag.current?.moved) return;
    const i = (e.target as SVGElement).dataset?.i;
    if (i === undefined) { if (mode === 'play') select(null); return; }
    const idx = Number(i);
    if (mode === 'pick') {
      const id = W.countries[idx].id;
      if (!allowed || allowed.includes(id)) onPick?.(id);
    } else if (mode === 'play') select(idx);
  };

  // --- colores ---
  const fill = (idx: number): string => {
    if (idx < 0) return 'rgb(110,120,118)';
    const base = BASE_COLOR[idx];
    if (mode !== 'play' || !game) {
      if (mode === 'pick') {
        const ok = !allowed || allowed.includes(W.countries[idx].id);
        const lit = hover === idx && ok;
        return css(ok ? mix(base, [255, 255, 255], lit ? 0.35 : 0) : LOCKED);
      }
      return css(base);
    }
    return css(countryColor(idx, game, layer));
  };

  const k = cam.k;
  const mr = 4.2 / (k * fit().s);
  const tf = `translate(${cam.tx} ${cam.ty}) scale(${cam.k})`;
  const vb = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`;

  return (
    <div ref={wrap} className={`mapwrap ${tint ? 'tint' : ''} ${mode}`} onPointerDown={onDown} onPointerMove={onMove} onPointerLeave={() => setHover(null)} onClick={onClick}>
      <svg className="map-svg" viewBox={vb} preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="bub" cx="35%" cy="30%"><stop offset="0" stopColor="#ffd3e6" /><stop offset="0.45" stopColor="#ff4f93" /><stop offset="1" stopColor="#b3004b" /></radialGradient>
          <radialGradient id="cbub" cx="35%" cy="30%"><stop offset="0" stopColor="#d8f2ff" /><stop offset="0.45" stopColor="#3aa9ff" /><stop offset="1" stopColor="#0a4fa8" /></radialGradient>
        </defs>
        <g transform={tf}>
          <g className="land">
            {SHAPES.map((sh) => (
              <path key={sh.key} d={sh.d} data-i={sh.idx >= 0 ? sh.idx : undefined} fill={fill(sh.idx)}
                className={`cty ${hover === sh.idx ? 'hov' : ''}`} />
            ))}
          </g>
          <path d={BORDERS_D} className="borders" />
          <g className="markers">
            {MARKER_IDX.map((i) => (
              <circle key={'m' + i} cx={CENTER[i][0]} cy={CENTER[i][1]} r={mr * (hover === i || selected === i ? 1.5 : 1)} data-i={i}
                fill={fill(i)} className={`cty mk ${hover === i ? 'hov' : ''}`} />
            ))}
          </g>
          {playing && game && SHAPES.map((sh) => (sh.idx >= 0 && game.countries[sh.idx].s + game.countries[sh.idx].i < 1 ? <path key={'x' + sh.key} d={sh.d} className="collapsed" /> : null))}
          {playing && game && SHAPES.map((sh) => (sh.idx >= 0 && game.countries[sh.idx].detected ? <path key={'d' + sh.key} d={sh.d} className="detected" /> : null))}
          {(hover !== null || selected !== null) && SHAPES.filter((sh) => sh.idx >= 0 && (sh.idx === hover || sh.idx === selected)).map((sh) => (
            <path key={'h' + sh.key} d={sh.d} className={sh.idx === selected ? 'selected' : 'hovered'} />
          ))}
        </g>
      </svg>
      {mode !== 'backdrop' && <TrafficLayer playing={playing} />}
      {playing && game && <BubbleFinder bubbles={game.bubbles} cam={cam} onGo={(x, y) => { const { s, ox, oy } = fit(); VIEW.tx = (VIEW.w / 2 - ox) / s - VIEW.k * x; VIEW.ty = (VIEW.h / 2 - oy) / s - VIEW.k * y; clampView(); syncCam(); }} />}
      <svg className="map-svg overlay" viewBox={vb} preserveAspectRatio="xMidYMid meet">
        <g transform={tf}>
          {AIR_HUBS.map((i) => <Hub key={'a' + i} i={i} kind="air" k={k} closed={playing && !!game?.countries[i].airClosed} />)}
          {PORT_HUBS.map((i) => <Hub key={'p' + i} i={i} kind="sea" k={k} closed={playing && !!game?.countries[i].seaClosed} />)}
          {playing && game && game.bubbles.map((b) => {
            const [x, y] = CENTER[b.c];
            return (
              <g key={b.id} transform={`translate(${x} ${y}) scale(${1 / k})`} className="bubble"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); setPops((p) => [...p, { id: b.id, x, y, v: b.kind === 'cure' ? -1 : b.value }]); setTimeout(() => setPops((p) => p.filter((q) => q.id !== b.id)), 900); collect(b.id); }}>
                <g transform={`translate(${b.ox} ${b.oy})`}>
                  <circle r="17" fill="none" stroke="#000" strokeWidth="5" opacity="0.55" className="bub-ring" />
                  <circle r="17" fill="none" stroke={RING[layer]} strokeWidth="2.6" className="bub-ring" />
                  <circle r="12.5" fill={b.kind === 'cure' ? 'url(#cbub)' : 'url(#bub)'} stroke="#fff" strokeWidth="1.2" className={`bub-c ${b.kind === 'cure' ? 'cure' : ''}`} />
                  <text y="3.4" textAnchor="middle" className="bub-t">{b.kind === 'cure' ? '✚' : '+' + b.value}</text>
                </g>
              </g>
            );
          })}
          {pops.map((p) => (
            <g key={'pop' + p.id} transform={`translate(${p.x} ${p.y}) scale(${1 / k})`} className="pop"><text textAnchor="middle" y="-14">{p.v < 0 ? '💉 −1,2 %' : '+' + p.v + ' DNA'}</text></g>
          ))}
        </g>
      </svg>
      {mode !== 'backdrop' && (
        <div className="zoom" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          <button onClick={() => zoomBy(1.5)} aria-label="+">+</button>
          <button onClick={() => zoomBy(1 / 1.5)} aria-label="−">−</button>
          <button onClick={() => apply(1, 0, 0)} aria-label="⌂">⌂</button>
        </div>
      )}
    </div>
  );
}

const Hub = memo(function Hub({ i, kind, k, closed }: { i: number; kind: 'air' | 'sea'; k: number; closed: boolean }) {
  const [x, y] = CENTER[i];
  const off = kind === 'air' ? [-2.5, -2.5] : [3.2, 2.5];
  return (
    <g transform={`translate(${x + off[0] / k} ${y + off[1] / k}) scale(${0.8 / k})`} className={`hub ${closed ? 'closed' : ''}`}>
      <rect x="-3.6" y="-3.6" width="7.2" height="7.2" rx="1.3" />
      {kind === 'air'
        ? <path d="M0 -3.4 L0.7 -1 L3.6 0.6 L3.6 1.3 L0.7 0.6 L0.6 2.4 L1.6 3.2 L1.6 3.7 L0 3.3 L-1.6 3.7 L-1.6 3.2 L-0.6 2.4 L-0.7 0.6 L-3.6 1.3 L-3.6 0.6 L-0.7 -1 Z" className="ico" />
        : <g className="ico2"><circle cx="0" cy="-2.7" r="0.9" /><path d="M0 -1.8 V3 M-2 -0.6 H2 M-3 1 Q-2.4 3.2 0 3.2 Q2.4 3.2 3 1" /></g>}
      {closed && <path d="M-4.5 4.5 L4.5 -4.5" className="slash" />}
    </g>
  );
});

export default memo(MapView);

/** Ayuda visual: flechas en el borde del mapa hacia las burbujas de ADN que quedaron fuera de la vista. */
function BubbleFinder({ bubbles, cam, onGo }: { bubbles: import('../game/types').Bubble[]; cam: { k: number; tx: number; ty: number }; onGo: (x: number, y: number) => void }) {
  void cam;
  const es = useStore((s) => s.lang) === 'es';
  const hidden = useStore((s) => s.upgradesOpen || s.newsOpen);
  const M = 34; // margen: lo tapado por la interfaz tambien cuenta como "fuera"
  const topM = 70, botM = 100;
  const out: { id: number; ax: number; ay: number; ang: number; x: number; y: number; cure: boolean; v: number }[] = [];
  for (const b of bubbles) {
    if (b.auto) continue;
    const [x, y] = CENTER[b.c];
    const [sx, sy] = toScreen(x, y);
    if (sx >= M && sx <= VIEW.w - M && sy >= topM && sy <= VIEW.h - botM) continue;
    const cx = VIEW.w / 2, cy = VIEW.h / 2;
    const dx = sx - cx, dy = sy - cy;
    const sc = Math.min((cx - M) / Math.max(1e-6, Math.abs(dx)), (cy - Math.max(topM, botM)) / Math.max(1e-6, Math.abs(dy)), 1e6);
    out.push({ id: b.id, ax: cx + dx * sc, ay: cy + dy * sc, ang: Math.atan2(dy, dx), x, y, cure: b.kind === 'cure', v: b.value });
  }
  if (!out.length || hidden) return null;
  return (
    <div className="bfinder">
      {out.slice(0, 8).map((o) => (
        <button key={o.id} className={`barrow ${o.cure ? 'cure' : ''}`} style={{ left: o.ax, top: o.ay }} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onGo(o.x, o.y); }} aria-label="bubble">
          <span className="ar" style={{ transform: `rotate(${o.ang}rad)` }}>➤</span>
          <span className="bv">{o.cure ? '✚' : '+' + o.v}</span>
        </button>
      ))}
      <div className="bcount">⬤ {out.length} {es ? (out.length === 1 ? 'burbuja fuera de vista' : 'burbujas fuera de vista') : (out.length === 1 ? 'bubble off-screen' : 'bubbles off-screen')}</div>
    </div>
  );
}
