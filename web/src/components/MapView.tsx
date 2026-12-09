import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { BASE_COLOR, BORDERS_D, CENTER, SHAPES } from '../game/geo';
import { AIR_HUBS, PORT_HUBS } from '../game/traffic';
import { VB, VIEW, clampView, fit, zoomAt } from '../game/view';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import TrafficLayer from './TrafficLayer';

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const INFECTED: RGB = [214, 24, 44];
const DEAD: RGB = [58, 8, 20];
const SHIELD: RGB = [70, 150, 255];

interface Props {
  mode: 'play' | 'pick' | 'backdrop';
  allowed?: string[] | null;
  onPick?: (id: string) => void;
  tint?: boolean; // pantalla de evolucion: mapa rosado con rejilla
}

function MapView({ mode, allowed, onPick, tint }: Props) {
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
        return css(ok ? mix(base, [255, 255, 255], lit ? 0.35 : 0) : mix(base, [40, 50, 60], 0.55));
      }
      return css(base);
    }
    const c = game.countries[idx];
    if (layer === 'response') return css(mix(mix(base, [50, 60, 70], 0.55), SHIELD, c.measures * 0.9));
    const inf = c.i + c.d;
    if (inf < 0.5) return css(base);
    const f = inf / W.countries[idx].pop;
    const t = Math.min(1, Math.pow(f, 0.3) * 1.2);
    return css(mix(base, mix(INFECTED, DEAD, Math.pow(c.d / inf, 0.8)), t * 0.78));
  };

  const k = cam.k;
  const tf = `translate(${cam.tx} ${cam.ty}) scale(${cam.k})`;
  const vb = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`;

  return (
    <div ref={wrap} className={`mapwrap ${tint ? 'tint' : ''} ${mode}`} onPointerDown={onDown} onPointerMove={onMove} onPointerLeave={() => setHover(null)} onClick={onClick}>
      <svg className="map-svg" viewBox={vb} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="bub" cx="35%" cy="30%"><stop offset="0" stopColor="#ffd3e6" /><stop offset="0.45" stopColor="#ff4f93" /><stop offset="1" stopColor="#b3004b" /></radialGradient>
        </defs>
        <g transform={tf}>
          <g className="land">
            {SHAPES.map((sh) => (
              <path key={sh.key} d={sh.d} data-i={sh.idx >= 0 ? sh.idx : undefined} fill={fill(sh.idx)}
                className={`cty ${hover === sh.idx ? 'hov' : ''}`} />
            ))}
          </g>
          <path d={BORDERS_D} className="borders" />
          {playing && game && SHAPES.map((sh) => (sh.idx >= 0 && game.countries[sh.idx].detected ? <path key={'d' + sh.key} d={sh.d} className="detected" /> : null))}
          {(hover !== null || selected !== null) && SHAPES.filter((sh) => sh.idx >= 0 && (sh.idx === hover || sh.idx === selected)).map((sh) => (
            <path key={'h' + sh.key} d={sh.d} className={sh.idx === selected ? 'selected' : 'hovered'} />
          ))}
        </g>
      </svg>
      {mode !== 'backdrop' && <TrafficLayer playing={playing} />}
      <svg className="map-svg overlay" viewBox={vb} preserveAspectRatio="xMidYMid slice">
        <g transform={tf}>
          {AIR_HUBS.map((i) => <Hub key={'a' + i} i={i} kind="air" k={k} closed={playing && !!game?.countries[i].airClosed} />)}
          {PORT_HUBS.map((i) => <Hub key={'p' + i} i={i} kind="sea" k={k} closed={playing && !!game?.countries[i].seaClosed} />)}
          {playing && game && game.bubbles.map((b) => {
            const [x, y] = CENTER[b.c];
            return (
              <g key={b.id} transform={`translate(${x} ${y}) scale(${1 / k})`} className="bubble"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); setPops((p) => [...p, { id: b.id, x, y, v: b.value }]); setTimeout(() => setPops((p) => p.filter((q) => q.id !== b.id)), 900); collect(b.id); }}>
                <g transform={`translate(${b.ox} ${b.oy})`}>
                  <circle r="9.5" fill="url(#bub)" stroke="#fff" strokeWidth="1.2" className="bub-c" />
                  <text y="3.4" textAnchor="middle" className="bub-t">+{b.value}</text>
                </g>
              </g>
            );
          })}
          {pops.map((p) => (
            <g key={'pop' + p.id} transform={`translate(${p.x} ${p.y}) scale(${1 / k})`} className="pop"><text textAnchor="middle" y="-14">+{p.v} DNA</text></g>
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
  const off = kind === 'air' ? [-3, -3] : [4, 3];
  return (
    <g transform={`translate(${x + off[0] / k} ${y + off[1] / k}) scale(${1 / k})`} className={`hub ${closed ? 'closed' : ''}`}>
      <rect x="-4.5" y="-4.5" width="9" height="9" rx="1.6" />
      {kind === 'air'
        ? <path d="M0 -3.4 L0.7 -1 L3.6 0.6 L3.6 1.3 L0.7 0.6 L0.6 2.4 L1.6 3.2 L1.6 3.7 L0 3.3 L-1.6 3.7 L-1.6 3.2 L-0.6 2.4 L-0.7 0.6 L-3.6 1.3 L-3.6 0.6 L-0.7 -1 Z" className="ico" />
        : <g className="ico2"><circle cx="0" cy="-2.7" r="0.9" /><path d="M0 -1.8 V3 M-2 -0.6 H2 M-3 1 Q-2.4 3.2 0 3.2 Q2.4 3.2 3 1" /></g>}
      {closed && <path d="M-4.5 4.5 L4.5 -4.5" className="slash" />}
    </g>
  );
});

export default memo(MapView);
