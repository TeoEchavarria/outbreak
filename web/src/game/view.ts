import { MAP_H, MAP_W } from './geo';

/** Estado de la camara del mapa plano compartido entre el SVG y el canvas. */
export const VIEW = { k: 1, tx: 0, ty: 0, w: 1, h: 1 };
export const VB = { x: 0, y: 0, w: MAP_W, h: MAP_H };

/** Ajuste "contain": todo el mapa visible al inicio; con zoom se puede arrastrar. */
export function fit(): { s: number; ox: number; oy: number } {
  const s = Math.min(VIEW.w / VB.w, VIEW.h / VB.h);
  return { s, ox: (VIEW.w - VB.w * s) / 2 - VB.x * s, oy: (VIEW.h - VB.h * s) / 2 - VB.y * s };
}
/** Coordenadas del mapa -> pixeles de pantalla (aplicando zoom). */
export function toScreen(x: number, y: number): [number, number] {
  const { s, ox, oy } = fit();
  return [ox + (VIEW.tx + VIEW.k * x) * s, oy + (VIEW.ty + VIEW.k * y) * s];
}
export function clampView() {
  const { s, ox, oy } = fit();
  const k = VIEW.k;
  // si el mapa cabe en esa direccion se centra; si no, no deja ver fuera de sus bordes
  if (k * VB.w * s <= VIEW.w + 0.5) VIEW.tx = 0;
  else VIEW.tx = Math.min(-ox / s, Math.max((VIEW.w - ox) / s - k * VB.w, VIEW.tx));
  if (k * VB.h * s <= VIEW.h + 0.5) VIEW.ty = 0;
  else VIEW.ty = Math.min(-oy / s, Math.max((VIEW.h - oy) / s - k * VB.h, VIEW.ty));
}
/** Zoom alrededor de un punto de pantalla. */
export function zoomAt(px: number, py: number, k2: number) {
  const { s, ox, oy } = fit();
  const xm = ((px - ox) / s - VIEW.tx) / VIEW.k, ym = ((py - oy) / s - VIEW.ty) / VIEW.k;
  VIEW.k = Math.min(8, Math.max(1, k2));
  VIEW.tx = (px - ox) / s - VIEW.k * xm;
  VIEW.ty = (py - oy) / s - VIEW.k * ym;
  clampView();
}
