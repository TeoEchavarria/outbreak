import { makeLimiter, sanitizeTelemetry, validateRun } from '../server/validate.mjs';
import { botGate } from './_guard.mjs';
import { clientIp, players, secret } from './_db.mjs';

const limiter = makeLimiter();
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({});
  if (!(await botGate(req, res))) return;
  if (!limiter('r:' + clientIp(req))) return res.status(429).json({});
  try {
    const r = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const why = validateRun(r, { secret: secret() });
    if (why) return res.status(422).json({ error: why });
    const { col, nonces } = await players();
    try { await nonces.insertOne({ _id: r.n, at: new Date() }); } catch { return res.status(422).json({ error: 'repetido' }); } // un nonce = una partida (entre instancias)
    const stars = Math.max(0, Math.min(3, Number(r.stars) || 0));
    await col.updateOne({ _id: r.id }, { $setOnInsert: { username: String(r.name ?? 'anon').slice(0, 24) }, $inc: { stars_total: stars, score_total: r.score, worlds_cleared: r.won ? 1 : 0 }, $max: { highest_level: Number(r.level) || 0 }, $currentDate: { updated_at: true } }, { upsert: true });
    const tel = sanitizeTelemetry(r.tel);
    if (tel) { try { const { db } = await players(); await db.collection('runs').insertOne({ ...tel, pid: r.id, at: new Date() }); } catch { /* la telemetria nunca rompe el ranking */ } } // sin nombre, IP ni texto libre
    return res.status(204).end();
  } catch { return res.status(400).json({ error: 'bad' }); }
}
