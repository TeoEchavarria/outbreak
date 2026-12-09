import { makeLimiter, validateFeedback } from '../server/validate.mjs';
import { botGate } from './_guard.mjs';
import { clientIp, players, secret } from './_db.mjs';

const limiter = makeLimiter({ windowMs: 10 * 60 * 1000, max: 4 }); // 4 comentarios / 10 min por IP y instancia (ademas de la regla del firewall)
const clean = (s) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({});
  if (!(await botGate(req, res))) return;
  if (!limiter('f:' + clientIp(req))) return res.status(429).json({});
  try {
    const f = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const why = validateFeedback(f, { secret: secret() });
    if (why) return res.status(422).json({ error: why });
    const { nonces, db } = await players();
    try { await nonces.insertOne({ _id: f.n, at: new Date() }); } catch { return res.status(422).json({ error: 'repetido' }); }
    await db.collection('feedback').insertOne({ rating: f.rating, category: f.category, text: clean(f.text), lang: f.lang === 'en' ? 'en' : 'es', screen: String(f.screen ?? '').slice(0, 20), at: new Date() }); // sin IP ni datos personales
    return res.status(204).end();
  } catch { return res.status(400).json({ error: 'bad' }); }
}
