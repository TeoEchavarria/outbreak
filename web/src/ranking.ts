// Ranking: local por defecto; si VITE_RANKING_URL esta definido usa el servidor (server/ranking.mjs, MongoDB).
export type Metric = 'stars' | 'score' | 'worlds';
export interface Row { rank: number; id: string; name: string; stars: number; score: number; worlds: number }

const URL_BASE: string | undefined = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_RANKING_URL;
const ID_KEY = 'outbreak:playerId';
export function playerId(): string {
  try { let id = localStorage.getItem(ID_KEY); if (!id) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); } return id; } catch { return 'local'; }
}
export const remote = () => !!URL_BASE;

// Evidencia de juego humano: solo cuentan eventos de confianza (isTrusted); los scripts que despachan eventos sinteticos no suman.
let humanEvents = 0;
export const humanScore = () => humanEvents;
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, (e) => { if (e.isTrusted) humanEvents++; }, { capture: true, passive: true });
}
let nonce: { n: string; ts: number; sig: string } | null = null;
export const hasServer = () => !!URL_BASE;
export async function fetchNonce(): Promise<{ n: string; ts: number; sig: string } | null> {
  if (!URL_BASE) return null;
  try { const r = await fetch(URL_BASE + '/nonce'); return r.ok ? ((await r.json()) as { n: string; ts: number; sig: string }) : null; } catch { return null; }
}
export interface FeedbackIn { rating: number; category: string; text: string; lang: string; screen: string; website?: string }
/** Envia un comentario rapido al servidor (con nonce y evidencia humana). Devuelve false si no se pudo (se ofrece GitHub). */
export async function submitFeedback(f: FeedbackIn, nonceIn: { n: string; ts: number; sig: string } | null): Promise<boolean> {
  if (!URL_BASE || !nonceIn) return false;
  try { const r = await fetch(URL_BASE + '/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, ...nonceIn, h: humanEvents }) }); return r.ok; } catch { return false; }
}
/** Pide un nonce firmado al iniciar la partida (el servidor exige un tiempo minimo desde su emision). */
export async function beginRun() {
  if (!URL_BASE) return;
  try { const r = await fetch(URL_BASE + '/nonce'); if (r.ok) nonce = (await r.json()) as typeof nonce; } catch { nonce = null; }
}

export async function submitRun(r: { name: string; score: number; stars: number; won: boolean; level: number; days?: number }, tel?: unknown) {
  if (!URL_BASE || !nonce) return;
  try { await fetch(URL_BASE + '/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: playerId(), ...r, ...nonce, h: humanEvents, tel }) }); } catch { /* sin red: se ignora */ }
  nonce = null;
}

/** Ordena filas por metrica con desempate determinista (puntaje, estrellas, id). */
export function sortRows(rows: Omit<Row, 'rank'>[], metric: Metric): Row[] {
  const key = (r: Omit<Row, 'rank'>) => (metric === 'stars' ? [r.stars, r.score] : metric === 'score' ? [r.score, r.stars] : [r.worlds, r.score]);
  return [...rows].sort((a, b) => key(b)[0] - key(a)[0] || key(b)[1] - key(a)[1] || a.id.localeCompare(b.id)).map((r, i) => ({ ...r, rank: i + 1 }));
}

export async function getRanking(metric: Metric, local: Omit<Row, 'rank'>): Promise<Row[]> {
  if (URL_BASE) {
    try { const r = await fetch(`${URL_BASE}/ranking?metric=${metric}&limit=20`); if (r.ok) return (await r.json()) as Row[]; } catch { /* cae a local */ }
  }
  return sortRows([local], metric);
}
