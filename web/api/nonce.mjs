import { issueNonce, makeLimiter } from '../server/validate.mjs';
import { botGate } from './_guard.mjs';
import { clientIp, secret } from './_db.mjs';

const limiter = makeLimiter();
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({});
  if (!(await botGate(req, res))) return;
  if (!limiter('n:' + clientIp(req))) return res.status(429).json({});
  try { return res.status(200).json(issueNonce(secret())); } catch { return res.status(500).json({ error: 'config' }); }
}
