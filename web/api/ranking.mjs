import { players } from './_db.mjs';

const SORT = {
  stars: { stars_total: -1, score_total: -1, updated_at: 1 },
  score: { score_total: -1, stars_total: -1, updated_at: 1 },
  worlds: { worlds_cleared: -1, score_total: -1, updated_at: 1 },
};
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') return res.status(405).json({});
  try {
    const metric = Object.hasOwn(SORT, req.query.metric) ? req.query.metric : 'stars';
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const { col } = await players();
    const rows = await col.find({}, { projection: { username: 1, stars_total: 1, score_total: 1, worlds_cleared: 1 } }).sort(SORT[metric]).limit(limit).toArray();
    return res.status(200).json(rows.map((d, i) => ({ rank: i + 1, id: String(d._id).slice(0, 8), name: d.username, stars: d.stars_total ?? 0, score: d.score_total ?? 0, worlds: d.worlds_cleared ?? 0 })));
  } catch { return res.status(500).json({ error: 'db' }); }
}
