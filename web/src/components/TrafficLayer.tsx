import { useEffect, useRef } from 'react';
import { CENTER } from '../game/geo';
import { TRAFFIC, TRAIL_LIFE, type Vehicle } from '../game/traffic';
import { VIEW, toScreen } from '../game/view';
import { useStore } from '../store';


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

      // estelas de aviones infectados A->B (fade 2.5 s, max 15)
      for (const tr of TRAFFIC.trails) {
        const a = 1 - tr.age / TRAIL_LIFE;
        ctx.strokeStyle = `rgba(255,60,80,${0.55 * a})`; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const q = arcPoint({ kind: 'air', from: tr.from, to: tr.to }, i / 24); const [sx, sy] = toScreen(q.x, q.y); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
        ctx.stroke();
      }
      ctx.setLineDash([]);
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
