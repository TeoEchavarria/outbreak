// Ranking: local por defecto; si VITE_RANKING_URL esta definido usa el servidor (server/ranking.mjs, MongoDB).
export type Metric = 'stars' | 'score' | 'worlds';
export interface Row { rank: number; id: string; name: string; stars: number; score: number; worlds: number }

const URL_BASE: string | undefined = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_RANKING_URL;
const ID_KEY = 'outbreak:playerId';
export function playerId(): string {
  try { let id = localStorage.getItem(ID_KEY); if (!id) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); } return id; } catch { return 'local'; }
}
export const remote = () => !!URL_BASE;

export async function submitRun(r: { name: string; score: number; stars: number; won: boolean; level: number }) {
  if (!URL_BASE) return;
  try { await fetch(URL_BASE + '/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: playerId(), ...r }) }); } catch { /* sin red: se ignora */ }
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
