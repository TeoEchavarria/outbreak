// Servidor opcional de ranking (MongoDB). Uso: MONGODB_URI=... PORT=8787 node ranking.mjs
// La URI NUNCA va en el repo: solo por variable de entorno. El cliente lo usa si VITE_RANKING_URL esta definido.
import http from 'node:http';
import { MongoClient } from 'mongodb';
import { issueNonce, makeLimiter, MAX_SCORE_PER_RUN, validateRun } from './validate.mjs';

const uri = process.env.MONGODB_URI;
if (!uri) { console.error('Falta MONGODB_URI'); process.exit(1); }
const client = new MongoClient(uri, { maxPoolSize: 20, minPoolSize: 2, serverSelectionTimeoutMS: 5000 });
await client.connect();
const players = client.db(process.env.MONGODB_DB ?? 'outbreak').collection('players');
await players.createIndex({ stars_total: -1, score_total: -1, updated_at: 1 });
await players.createIndex({ score_total: -1, stars_total: -1, updated_at: 1 });
await players.createIndex({ worlds_cleared: -1, score_total: -1, updated_at: 1 });

const SORT = {
  stars: { stars_total: -1, score_total: -1, updated_at: 1 },
  score: { score_total: -1, stars_total: -1, updated_at: 1 },
  worlds: { worlds_cleared: -1, score_total: -1, updated_at: 1 },
};
const SECRET = process.env.RANKING_SECRET;
if (!SECRET) { console.error('Falta RANKING_SECRET (cadena aleatoria larga)'); process.exit(1); }
const limiter = makeLimiter();
const usedNonces = new Set();
const cors = { 'Access-Control-Allow-Origin': process.env.CORS_ORIGIN ?? '*', 'Access-Control-Allow-Headers': 'content-type', 'Content-Type': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  try {
    if (req.method === 'GET' && url.pathname === '/ranking') {
      const metric = url.searchParams.get('metric') in SORT ? url.searchParams.get('metric') : 'stars';
      const limit = Math.min(50, Number(url.searchParams.get('limit') ?? 20));
      const rows = await players.find({}, { projection: { username: 1, stars_total: 1, score_total: 1, worlds_cleared: 1 } }).sort(SORT[metric]).limit(limit).toArray();
      res.writeHead(200, cors);
      return res.end(JSON.stringify(rows.map((d, i) => ({ rank: i + 1, id: d._id, name: d.username, stars: d.stars_total ?? 0, score: d.score_total ?? 0, worlds: d.worlds_cleared ?? 0 }))));
    }
    const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
    if (req.method === 'GET' && url.pathname === '/nonce') {
      if (!limiter('n:' + ip)) { res.writeHead(429, cors); return res.end('{}'); }
      res.writeHead(200, cors); return res.end(JSON.stringify(issueNonce(SECRET)));
    }
    if (req.method === 'POST' && url.pathname === '/run') {
      if (!limiter('r:' + ip)) { res.writeHead(429, cors); return res.end('{}'); }
      let body = ''; for await (const c of req) { body += c; if (body.length > 4096) throw new Error('grande'); }
      const r = JSON.parse(body);
      const why = validateRun(r, { secret: SECRET, used: usedNonces });
      if (why) { res.writeHead(422, cors); return res.end(JSON.stringify({ error: why })); }
      const score = Math.max(0, Math.min(MAX_SCORE_PER_RUN, Number(r.score) || 0));
      const stars = Math.max(0, Math.min(3, Number(r.stars) || 0));
      if (typeof r.id !== 'string' || r.id.length > 64) throw new Error('id');
      await players.updateOne({ _id: r.id }, { $setOnInsert: { username: String(r.name ?? 'anon').slice(0, 24) }, $inc: { stars_total: stars, score_total: score, worlds_cleared: r.won ? 1 : 0 }, $max: { highest_level: Number(r.level) || 0 }, $currentDate: { updated_at: true } }, { upsert: true });
      res.writeHead(204, cors); return res.end();
    }
    res.writeHead(404, cors); res.end('{}');
  } catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: String(e.message ?? e) })); }
}).listen(Number(process.env.PORT ?? 8787));
