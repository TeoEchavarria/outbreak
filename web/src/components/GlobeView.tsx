import { useEffect, useRef } from 'react';
import { geoDistance, geoInterpolate, geoOrthographic, geoPath, geoRotation } from 'd3-geo';
import { BASE_COLOR, CENTER_LL, MARKER_IDX } from '../game/geo';
import { LOCKED, NO_DATA, countryColor, css, mix } from '../game/colors';
import { GLOBE_FEATS, buildDotsStep, featureAt } from '../game/globe';
import { AIR_HUBS, PORT_HUBS, TRAFFIC, TRAIL_LIFE } from '../game/traffic';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import type { MapProps } from './MapView';
import { drawPlane, drawShip } from './TrafficLayer';

const PLANE = new Path2D('M0 -3.4 L0.7 -1 L3.6 0.6 L3.6 1.3 L0.7 0.6 L0.6 2.4 L1.6 3.2 L1.6 3.7 L0 3.3 L-1.6 3.7 L-1.6 3.2 L-0.6 2.4 L-0.7 0.6 L-3.6 1.3 L-3.6 0.6 L-0.7 -1 Z');
const ANCHOR = new Path2D('M0 -1.8 V3 M-2 -0.6 H2 M-3 1 Q-2.4 3.2 0 3.2 Q2.4 3.2 3 1');
const STARS = Array.from({ length: 260 }, (_, i) => ({ x: ((i * 9301 + 49297) % 233280) / 233280, y: ((i * 7919 + 12345) % 233280) / 233280, r: 0.4 + ((i * 31) % 10) / 9, a: 0.3 + ((i * 17) % 7) / 10 }));

export default function GlobeView({ mode, allowed, onPick, tint }: MapProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ mode, allowed, onPick });
  live.current = { mode, allowed, onPick };
  const api = useRef({ zoom: (_f: number) => {}, reset: () => {} });

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const proj = geoOrthographic().clipAngle(90);
    const path = geoPath(proj, ctx);
    let w = 1, h = 1, dpr = 1;
    const cen: [number, number] = [-20, 22];
    let zoom = 1, vx = 0, vy = 0;
    let tween: { to: [number, number]; t: number; from: [number, number] } | null = null;
    let idle = 0;
    const drag = { on: false, x: 0, y: 0, moved: 0, id: -1 };
    const pops: { x: number; y: number; v: number; t: number }[] = [];
    let bubbleHits: { id: number; x: number; y: number }[] = [];
    let rimHits: { x: number; y: number; lng: number; lat: number }[] = [];
    const RING: Record<string, string> = { infection: '#ffffff', wealth: '#ff3df2', response: '#ffee33' };
    let raf = 0, last = performance.now();
    let popTick = -1;

    const radius = () => Math.min(w, h) * 0.44 * zoom;
    const resize = () => {
      const r = cv.parentElement!.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv.parentElement!);

    const visible = (lng: number, lat: number, margin = 0.04) => geoDistance(cen, [lng, lat]) < Math.PI / 2 - margin;
    const lookAt = (lng: number, lat: number) => { tween = { from: [cen[0], cen[1]], to: [lng, lat], t: 0 }; };
    const gs0 = useStore.getState();
    const start = gs0.game ? W.index.get(gs0.game.startId) : undefined;
    if (start !== undefined) lookAt(CENTER_LL[start][0], CENTER_LL[start][1]);
    TRAFFIC.reset();

    api.current = {
      zoom: (f) => { zoom = Math.min(6, Math.max(0.7, zoom * f)); },
      reset: () => { zoom = 1; lookAt(-20, 22); },
    };

    const setup = () => {
      proj.rotate([-cen[0], -cen[1]]).translate([w / 2, h / 2]).scale(radius());
    };

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const st = useStore.getState();
      const L = live.current;
      const playing = L.mode === 'play' && !!st.game;
      buildDotsStep(3);
      // movimiento: tween, inercia o giro lento en reposo
      if (tween) {
        tween.t = Math.min(1, tween.t + dt / 0.8);
        const e = 1 - Math.pow(1 - tween.t, 3);
        let dl = tween.to[0] - tween.from[0];
        if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
        cen[0] = tween.from[0] + dl * e;
        cen[1] = tween.from[1] + (tween.to[1] - tween.from[1]) * e;
        if (tween.t >= 1) tween = null;
      } else if (!drag.on) {
        if (Math.abs(vx) + Math.abs(vy) > 0.5) { cen[0] -= vx * dt; cen[1] += vy * dt; vx *= 0.94; vy *= 0.94; idle = 0; }
        else { idle += dt; if (!playing && idle > 2) cen[0] += 3 * dt; }
      }
      if (cen[0] > 180) cen[0] -= 360; else if (cen[0] < -180) cen[0] += 360;
      cen[1] = Math.max(-80, Math.min(80, cen[1]));
      setup();
      TRAFFIC.update(dt, playing ? st.game : null, playing ? st.speed : 1);

      const R = radius(), cx = w / 2, cy = h / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // espacio y estrellas
      const bg = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(w, h) * 0.8);
      bg.addColorStop(0, '#0a1a3a'); bg.addColorStop(1, '#01040b');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      for (const s of STARS) { ctx.fillStyle = `rgba(255,255,255,${s.a})`; ctx.fillRect(s.x * w, s.y * h, s.r, s.r); }
      // atmosfera
      const halo = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.22);
      halo.addColorStop(0, 'rgba(90,180,255,0.65)'); halo.addColorStop(0.35, 'rgba(60,140,255,0.22)'); halo.addColorStop(1, 'rgba(40,100,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();
      // oceano
      const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      sea.addColorStop(0, '#2a9ad8'); sea.addColorStop(0.6, '#0f5c9c'); sea.addColorStop(1, '#06305f');
      ctx.fillStyle = sea; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
      // paises
      ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      const hov = st.hover, sel = st.selected;
      const colorOf = (idx: number) => {
        let col = idx < 0 ? NO_DATA : BASE_COLOR[idx];
        if (L.mode === 'pick' && idx >= 0) {
          const ok = !L.allowed || L.allowed.includes(W.countries[idx].id);
          col = ok ? mix(col, [255, 255, 255], hov === idx ? 0.35 : 0) : LOCKED;
        } else if (playing && st.game) col = countryColor(idx, st.game, st.layer);
        return css(col);
      };
      for (const g of GLOBE_FEATS) {
        ctx.fillStyle = colorOf(g.idx);
        ctx.beginPath(); path(g.f); ctx.fill(); ctx.stroke();
        if (playing && st.game && g.idx >= 0 && st.layer === 'infection' && st.game.countries[g.idx].s + st.game.countries[g.idx].i < 1) {
          ctx.save(); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(); ctx.restore(); ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        }
      }
      // islas diminutas y paises sin poligono: marcadores
      const mr = Math.max(2.4, Math.min(5, R / 120));
      for (const i of MARKER_IDX) {
        const [lng, lat] = CENTER_LL[i];
        if (!visible(lng, lat, 0.03)) continue;
        const p = proj([lng, lat]);
        if (!p) continue;
        ctx.fillStyle = colorOf(i); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = hov === i || sel === i ? 2 : 1;
        ctx.beginPath(); ctx.arc(p[0], p[1], mr * (hov === i || sel === i ? 1.5 : 1), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // sombreado (luz arriba a la izquierda)
      const shade = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.15, cx, cy, R * 1.02);
      shade.addColorStop(0, 'rgba(255,255,255,0.10)'); shade.addColorStop(0.55, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,8,30,0.62)');
      ctx.fillStyle = shade; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
      // resaltado
      for (const idx of [hov, sel]) {
        if (idx === null || idx === undefined || MARKER_IDX.includes(idx)) continue;
        const g = GLOBE_FEATS.find((q) => q.idx === idx);
        if (!g) continue;
        ctx.lineWidth = idx === sel ? 2.2 : 1.6; ctx.strokeStyle = '#fff';
        ctx.beginPath(); path(g.f); ctx.stroke();
      }
      // aeropuertos y puertos
      const hs = Math.max(3.4, Math.min(6, R / 115));
      const hubs = (ids: number[], air: boolean) => {
        for (const i of ids) {
          const [lng, lat] = CENTER_LL[i];
          if (!visible(lng, lat, 0.12)) continue;
          const p = proj([lng, lat]);
          if (!p) continue;
          const closed = playing && !!st.game && (air ? st.game.countries[i].airClosed : st.game.countries[i].seaClosed);
          const x = p[0] + (air ? -hs * 0.6 : hs * 0.8), y = p[1] + (air ? -hs * 0.6 : hs * 0.6);
          ctx.fillStyle = closed ? 'rgba(130,8,24,0.95)' : 'rgba(6,18,32,0.86)';
          ctx.beginPath(); ctx.roundRect(x - hs, y - hs, hs * 2, hs * 2, 2); ctx.fill();
          ctx.save(); ctx.translate(x, y); ctx.scale(hs / 4.6, hs / 4.6);
          if (air) { ctx.fillStyle = '#fff'; ctx.fill(PLANE); } else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.9; ctx.stroke(ANCHOR); }
          if (closed) { ctx.strokeStyle = '#ff7a7a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-4.5, 4.5); ctx.lineTo(4.5, -4.5); ctx.stroke(); }
          ctx.restore();
        }
      };
      hubs(AIR_HUBS, true); hubs(PORT_HUBS, false);
      // trafico: grandes circulos con elevacion
      const lift = (p: [number, number], hgt: number): [number, number] => [cx + (p[0] - cx) * (1 + hgt), cy + (p[1] - cy) * (1 + hgt)];
      for (const tr of TRAFFIC.trails) {
        const interp = geoInterpolate(CENTER_LL[tr.from], CENTER_LL[tr.to]);
        ctx.strokeStyle = `rgba(255,60,80,${0.55 * (1 - tr.age / TRAIL_LIFE)})`; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
        let pen = false; ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, ll = interp(t);
          const p = visible(ll[0], ll[1], 0.05) ? proj(ll) : null;
          if (!p) { pen = false; continue; }
          const q = lift(p, 0.07 * Math.sin(Math.PI * t));
          if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
        }
        ctx.stroke(); ctx.setLineDash([]);
      }
      for (const v of TRAFFIC.vehicles) {
        if (v.kind === 'land') continue;
        const interp = geoInterpolate(CENTER_LL[v.from], CENTER_LL[v.to]);
        const t = Math.min(1, v.t);
        const here = interp(t);
        if (!visible(here[0], here[1], 0.05)) continue;
        const hgt = (v.kind === 'air' ? 0.07 : 0.004) * Math.sin(Math.PI * t);
        const p0 = proj(here), p1 = proj(interp(Math.min(1, t + 0.02))), pt = proj(interp(Math.max(0, t - (v.kind === 'air' ? 0.07 : 0.05))));
        if (!p0 || !p1 || !pt) continue;
        const a = lift(p0, hgt), b = lift(p1, (v.kind === 'air' ? 0.07 : 0.004) * Math.sin(Math.PI * Math.min(1, t + 0.02))), tl = lift(pt, hgt);
        ctx.strokeStyle = v.cure ? 'rgba(80,190,255,0.9)' : v.infected ? 'rgba(255,60,80,0.8)' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = v.infected || v.cure ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(a[0], a[1]); ctx.stroke();
        ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
        const size = (v.kind === 'air' ? (v.infected ? 8 : 6.5) : v.infected ? 6.5 : 5) * Math.min(1.5, Math.max(0.8, R / 300));
        if (v.cure) { ctx.shadowColor = '#2aa8ff'; ctx.shadowBlur = 14; } else if (v.infected) { ctx.shadowColor = '#ff1030'; ctx.shadowBlur = 12; } else { ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 3; }
        ctx.fillStyle = v.cure ? '#3fb8ff' : v.infected ? '#ff2a3f' : '#fff';
        if (v.kind === 'air') drawPlane(ctx, size); else drawShip(ctx, size);
        ctx.restore();
      }
      for (const b of TRAFFIC.bursts) {
        const [lng, lat] = CENTER_LL[b.c];
        if (!visible(lng, lat)) continue;
        const p = proj([lng, lat]);
        if (!p) continue;
        const al = 1 - b.age / 1.1;
        ctx.strokeStyle = `rgba(255,40,70,${al})`; ctx.lineWidth = 2.5 * al + 0.5;
        ctx.beginPath(); ctx.arc(p[0], p[1], 5 + b.age * 34, 0, Math.PI * 2); ctx.stroke();
      }
      // burbujas reventadas solas (recoleccion automatica): numero flotante sobre el pais
      if (playing && st.game?.pops?.length && popTick !== st.game.tick) {
        popTick = st.game.tick;
        for (const q of st.game.pops) {
          const [lng, lat] = CENTER_LL[q.c];
          if (!visible(lng, lat, 0.06)) continue;
          const pp = proj([lng, lat]);
          if (pp) pops.push({ x: pp[0] + q.ox, y: pp[1] + q.oy, v: q.kind === 'cure' ? -1 : q.value, t: 0 });
        }
      }
      // burbujas de ADN
      bubbleHits = [];
      if (playing && st.game) {
        for (const b of st.game.bubbles) {
          const [lng, lat] = CENTER_LL[b.c];
          if (!visible(lng, lat, 0.06)) continue;
          const p = proj([lng, lat]);
          if (!p) continue;
          const x = p[0] + b.ox, y = p[1] + b.oy, r = 13.5 + Math.sin(now / 200 + b.id) * 1.4;
          const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r);
          if (b.kind === 'cure') { gr.addColorStop(0, '#d8f2ff'); gr.addColorStop(0.45, '#3aa9ff'); gr.addColorStop(1, '#0a4fa8'); ctx.shadowColor = 'rgba(60,170,255,0.95)'; }
          else { gr.addColorStop(0, '#ffd3e6'); gr.addColorStop(0.45, '#ff4f93'); gr.addColorStop(1, '#b3004b'); ctx.shadowColor = 'rgba(255,60,140,0.95)'; }
          ctx.shadowBlur = 10;
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0; ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
          ctx.lineWidth = 2.4; ctx.strokeStyle = RING[st.layer] ?? '#fff'; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = '900 11px Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.kind === 'cure' ? '✚' : '+' + b.value, x, y + 3.5);
          bubbleHits.push({ id: b.id, x, y });
        }
      }
      // buscador: bolitas en el borde del globo hacia las burbujas ocultas (otro hemisferio o fuera de vista)
      rimHits = [];
      if (playing && st.game && !st.upgradesOpen && !st.newsOpen) {
        const rot = geoRotation([-cen[0], -cen[1]]);
        const R0 = radius(), cx0 = w / 2, cy0 = h / 2;
        const seen: number[] = [];
        const hidden = st.game.bubbles.filter((b) => !visible(CENTER_LL[b.c][0], CENTER_LL[b.c][1], 0.06));
        for (const b of hidden) {
          const [lng, lat] = CENTER_LL[b.c];
          const [l2, p2] = rot([lng, lat]);
          const lr = l2 * Math.PI / 180, pr = p2 * Math.PI / 180;
          let dx = Math.cos(pr) * Math.sin(lr), dy = -Math.sin(pr);
          const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
          const ang = Math.atan2(dy, dx);
          if (seen.some((a) => Math.abs(a - ang) < 0.16)) continue; // agrupa las que apuntan casi a la misma direccion
          seen.push(ang);
          const n = hidden.filter((q) => { const [a, bb2] = rot([CENTER_LL[q.c][0], CENTER_LL[q.c][1]]); const ex = Math.cos(bb2 * Math.PI / 180) * Math.sin(a * Math.PI / 180), ey = -Math.sin(bb2 * Math.PI / 180); return Math.abs(Math.atan2(ey, ex) - ang) < 0.16; }).length;
          const x = cx0 + dx * (R0 + 20), y = cy0 + dy * (R0 + 20);
          if (x < 14 || y < 14 || x > w - 14 || y > h - 14) { /* queda fuera de pantalla: se ancla al borde del lienzo */ }
          const xx = Math.max(16, Math.min(w - 16, x)), yy = Math.max(16, Math.min(h - 16, y));
          ctx.beginPath(); ctx.arc(xx, yy, 12, 0, Math.PI * 2); ctx.fillStyle = b.kind === 'cure' ? '#3aa9ff' : '#ff4f93'; ctx.fill();
          ctx.lineWidth = 2.4; ctx.strokeStyle = RING[st.layer] ?? '#fff'; ctx.stroke();
          ctx.save(); ctx.translate(xx, yy); ctx.rotate(ang); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(9, -5); ctx.lineTo(9, 5); ctx.closePath(); ctx.fill(); ctx.restore();
          ctx.fillStyle = '#fff'; ctx.font = '900 10px Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n > 1 ? String(n) : '+' + b.value, xx, yy + 3.5);
          rimHits.push({ x: xx, y: yy, lng, lat });
        }
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i]; q.t += dt;
        if (q.t > 0.9) { pops.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - q.t / 0.9; ctx.fillStyle = '#ffd1e6'; ctx.strokeStyle = '#7a0030'; ctx.lineWidth = 2;
        ctx.font = '900 13px Roboto, sans-serif'; ctx.textAlign = 'center';
        const txt = q.v < 0 ? '💉 −1,2 %' : `+${q.v} DNA`; ctx.strokeText(txt, q.x, q.y - 16 - q.t * 24); ctx.fillText(txt, q.x, q.y - 16 - q.t * 24);
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // ---- interaccion ----
    const local = (e: PointerEvent | MouseEvent | WheelEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const countryAtScreen = (x: number, y: number): number => {
      const ll = proj.invert?.([x, y]);
      if (!ll || !Number.isFinite(ll[0]) || geoDistance(cen, ll as [number, number]) > Math.PI / 2) return -1;
      // marcadores (islas pequenas): se aciertan por cercania
      let best = -1, bd = 10;
      for (const i of MARKER_IDX) {
        const [lg, lt] = CENTER_LL[i];
        if (!visible(lg, lt, 0.03)) continue;
        const p = proj([lg, lt]);
        if (p && Math.hypot(p[0] - x, p[1] - y) < bd) { bd = Math.hypot(p[0] - x, p[1] - y); best = i; }
      }
      if (best >= 0) return best;
      const fi = featureAt(ll[0], ll[1]);
      return fi < 0 ? -1 : GLOBE_FEATS[fi].idx;
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      drag.on = true; drag.x = x; drag.y = y; drag.moved = 0; drag.id = e.pointerId; vx = vy = 0; tween = null;
      cv.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (drag.on) {
        const dx = x - drag.x, dy = y - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        const k = 57.3 / radius();
        cen[0] -= dx * k; cen[1] += dy * k;
        vx = (dx * k) * 60; vy = (dy * k) * 60;
        drag.x = x; drag.y = y;
      } else {
        const idx = countryAtScreen(x, y);
        const st = useStore.getState();
        if (st.hover !== (idx >= 0 ? idx : null)) st.setHover(idx >= 0 ? idx : null);
      }
    };
    const onUp = (e: PointerEvent) => {
      const wasDrag = drag.moved > 5;
      drag.on = false;
      try { cv.releasePointerCapture(e.pointerId); } catch { /* nada */ }
      if (wasDrag) return;
      const [x, y] = local(e);
      const L = live.current;
      const st = useStore.getState();
      const rim = rimHits.find((b) => Math.hypot(b.x - x, b.y - y) < 16);
      if (rim && L.mode === 'play') { lookAt(rim.lng, rim.lat); return; }
      const hit = bubbleHits.find((b) => Math.hypot(b.x - x, b.y - y) < 17);
      if (hit && L.mode === 'play') {
        const bb = st.game?.bubbles.find((b) => b.id === hit.id);
        if (bb) pops.push({ x: hit.x, y: hit.y, v: bb.kind === 'cure' ? -1 : bb.value, t: 0 });
        st.collect(hit.id);
        return;
      }
      const idx = countryAtScreen(x, y);
      if (L.mode === 'pick') {
        if (idx >= 0) { const id = W.countries[idx].id; if (!L.allowed || L.allowed.includes(id)) L.onPick?.(id); }
      } else if (L.mode === 'play') st.select(idx >= 0 ? idx : null);
    };
    const onDbl = (e: MouseEvent) => {
      const [x, y] = local(e);
      const idx = countryAtScreen(x, y);
      if (idx >= 0) lookAt(CENTER_LL[idx][0], CENTER_LL[idx][1]);
    };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); zoom = Math.min(6, Math.max(0.7, zoom * Math.exp(-e.deltaY * 0.0015))); };
    const onLeave = () => useStore.getState().setHover(null);
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp);
    cv.addEventListener('dblclick', onDbl); cv.addEventListener('wheel', onWheel, { passive: false }); cv.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('dblclick', onDbl); cv.removeEventListener('wheel', onWheel); cv.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className={`mapwrap globe ${tint ? 'tint' : ''} ${mode}`}>
      <canvas ref={ref} className="globe-canvas" />
      <div className="zoom" onPointerDown={(e) => e.stopPropagation()}>
        <button onClick={() => api.current.zoom(1.4)} aria-label="+">+</button>
        <button onClick={() => api.current.zoom(1 / 1.4)} aria-label="−">−</button>
        <button onClick={() => api.current.reset()} aria-label="⌂">⌂</button>
      </div>
    </div>
  );
}
