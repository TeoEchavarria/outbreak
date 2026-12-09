import { useEffect, useRef } from 'react';
import { CENTER, SHAPES } from '../game/geo';
import { TRAFFIC, type Vehicle } from '../game/traffic';
import { VIEW, toScreen, fit } from '../game/view';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';

// ---- puntos de infectados (rojo) y muertos (negro) dentro de cada pais ----
let DOTS: Float32Array[] | null = null;
const SPACING: number[] = []; // separacion media entre semillas por pais (unidades del mapa)
let SPR: { red: HTMLCanvasElement; dark: HTMLCanvasElement } | null = null;
/** Sprites de manchas suaves: el contagio se ve como una mancha que se extiende, no como puntos. */
function sprites() {
  if (SPR) return SPR;
  const mk = (stops: [number, string][]) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  };
  SPR = {
    red: mk([[0, 'rgba(255,50,75,0.5)'], [0.45, 'rgba(235,20,50,0.3)'], [0.8, 'rgba(200,0,40,0.1)'], [1, 'rgba(200,0,40,0)']]),
    dark: mk([[0, 'rgba(14,0,8,0.55)'], [0.5, 'rgba(22,0,12,0.38)'], [0.85, 'rgba(22,0,12,0.12)'], [1, 'rgba(22,0,12,0)']]),
  };
  return SPR;
}
function buildDots(): Float32Array[] {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d')!;
  const out: Float32Array[] = Array.from({ length: W.n }, () => new Float32Array(0));
  let seed = 99;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const sh of SHAPES) {
    if (sh.idx < 0 || !sh.d) continue;
    const path = new Path2D(sh.d);
    const [[x0, y0], [x1, y1]] = sh.b;
    const w = x1 - x0, h = y1 - y0;
    const count = Math.max(8, Math.min(120, Math.round(Math.sqrt(Math.max(1, w * h)) * 1.15)));
    const pts: number[] = [];
    for (let tries = 0; tries < count * 40 && pts.length < count * 2; tries++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h;
      if (ctx.isPointInPath(path, x, y)) pts.push(x, y);
    }
    out[sh.idx] = Float32Array.from(pts);
    SPACING[sh.idx] = Math.sqrt((w * h) / Math.max(1, pts.length / 2)) * 0.75;
  }
  return out;
}

export function drawPlane(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.2, size * 0.28);
  ctx.lineTo(-size * 0.55, size * 0.95);
  ctx.lineTo(-size * 0.75, size * 0.95);
  ctx.lineTo(-size * 0.5, size * 0.2);
  ctx.lineTo(-size * 0.85, size * 0.12);
  ctx.lineTo(-size * 1.0, size * 0.42);
  ctx.lineTo(-size * 1.1, size * 0.42);
  ctx.lineTo(-size * 1.0, 0);
  ctx.lineTo(-size * 1.1, -size * 0.42);
  ctx.lineTo(-size * 1.0, -size * 0.42);
  ctx.lineTo(-size * 0.85, -size * 0.12);
  ctx.lineTo(-size * 0.5, -size * 0.2);
  ctx.lineTo(-size * 0.75, -size * 0.95);
  ctx.lineTo(-size * 0.55, -size * 0.95);
  ctx.lineTo(-size * 0.2, -size * 0.28);
  ctx.closePath();
  ctx.fill();
}
export function drawShip(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(size * 0.55, size * 0.5);
  ctx.lineTo(-size * 0.9, size * 0.5);
  ctx.lineTo(-size * 0.9, -size * 0.5);
  ctx.lineTo(size * 0.55, -size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-size * 0.4, -size * 0.28, size * 0.5, size * 0.56);
}

export default function TrafficLayer({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    if (!DOTS) DOTS = buildDots();
    let raf = 0, last = performance.now();
    const resize = () => {
      const r = cv.parentElement!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv.parentElement!);
    TRAFFIC.reset();

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const st = useStore.getState();
      const g = playing ? st.game : null;
      TRAFFIC.update(dt, g, playing ? st.speed : 1);
      const dpr = cv.width / VIEW.w;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, VIEW.w, VIEW.h);
      const { s } = fit();
      const pxPerUnit = s * VIEW.k;

      // contagio: manchas suaves que crecen y se funden (rojo = infectados, oscuro = muertos)
      if (g && DOTS) {
        const spr = sprites();
        for (let i = 0; i < W.n; i++) {
          const c = g.countries[i];
          const inf = c.i + c.d;
          if (inf < 1) continue;
          const pts = DOTS[i];
          const total = pts.length / 2;
          if (!total) continue;
          const pop = W.countries[i].pop;
          const f = inf / pop;
          const nVis = Math.min(total, Math.max(1, Math.ceil(total * Math.min(1, Math.pow(f, 0.4) * 1.1))));
          const nBlack = Math.min(nVis, Math.round(nVis * (c.d / inf)));
          // el radio crece con la prevalencia: de punto pequeno a mancha que cubre su zona
          const rPx = Math.max(3, Math.min(26, (SPACING[i] || 2) * pxPerUnit * (0.9 + 1.5 * Math.min(1, f * 1.6))));
          for (let k = 0; k < nVis; k++) {
            const [sx, sy] = toScreen(pts[k * 2], pts[k * 2 + 1]);
            if (sx < -16 || sy < -16 || sx > VIEW.w + 16 || sy > VIEW.h + 16) continue;
            const dead = k < nBlack;
            const r = rPx * (dead ? 1 : 1 + 0.1 * Math.sin(now / 520 + k * 1.7));
            ctx.drawImage(dead ? spr.dark : spr.red, sx - r, sy - r, r * 2, r * 2);
          }
        }
      }

      // vehiculos
      for (const v of TRAFFIC.vehicles) {
        if (v.kind === 'land') continue;
        drawVehicle(ctx, v);
      }
      // pulsos por tierra y explosiones
      for (const b of TRAFFIC.bursts) {
        const [sx, sy] = toScreen(b.x, b.y);
        const a = 1 - b.age / 1.1;
        ctx.strokeStyle = `rgba(255,40,70,${a})`;
        ctx.lineWidth = 2.5 * a + 0.5;
        ctx.beginPath(); ctx.arc(sx, sy, 5 + b.age * 34, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(255,70,90,${a * 0.35})`;
        ctx.beginPath(); ctx.arc(sx, sy, 3 + b.age * 18, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [playing]);

  return <canvas ref={ref} className="traffic" />;
}

function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle) {
  const [sx, sy] = toScreen(v.px, v.py);
  if (sx < -20 || sy < -20 || sx > VIEW.w + 20 || sy > VIEW.h + 20) return;
  // estela
  const [tx, ty] = toScreen(...tail(v));
  ctx.strokeStyle = v.cure ? 'rgba(80,190,255,0.85)' : v.infected ? 'rgba(255,60,80,0.75)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = v.infected || v.cure ? 2 : 1.2;
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(v.ang);
  const size = v.kind === 'air' ? (v.infected || v.cure ? 8 : 6.5) : v.infected ? 6.5 : 5;
  if (v.cure) { ctx.shadowColor = '#2aa8ff'; ctx.shadowBlur = 14; }
  else if (v.infected) { ctx.shadowColor = '#ff1030'; ctx.shadowBlur = 12; }
  else { ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 3; }
  ctx.fillStyle = v.cure ? '#3fb8ff' : v.infected ? '#ff2a3f' : '#ffffff';
  if (v.kind === 'air') drawPlane(ctx, size); else drawShip(ctx, size);
  ctx.restore();
}

import { arcPoint } from '../game/traffic';
function tail(v: Vehicle): [number, number] {
  const p = arcPoint(v, Math.max(0, v.t - (v.kind === 'air' ? 0.07 : 0.05)));
  return [p.x, p.y];
}
void CENTER;
