// Conexion compartida a MongoDB para las funciones de Vercel (pool unico reutilizado entre invocaciones).
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI ?? process.env.MONGO_URI;
let client;
export async function players() {
  if (!uri) throw new Error('Falta MONGODB_URI');
  if (!client) {
    client = new MongoClient(uri, { maxPoolSize: 5, minPoolSize: 0, serverSelectionTimeoutMS: 5000 });
    await client.connect();
  }
  const db = client.db(process.env.MONGODB_DB ?? process.env.MONGO_DB ?? 'outbreak');
  const col = db.collection('players');
  await Promise.all([
    col.createIndex({ stars_total: -1, score_total: -1, updated_at: 1 }),
    col.createIndex({ score_total: -1, stars_total: -1, updated_at: 1 }),
    col.createIndex({ worlds_cleared: -1, score_total: -1, updated_at: 1 }),
    db.collection('used_nonces').createIndex({ at: 1 }, { expireAfterSeconds: 24 * 3600 }),
  ]);
  return { col, nonces: db.collection('used_nonces'), db };
}
export const secret = () => { const s = process.env.RANKING_SECRET; if (!s) throw new Error('Falta RANKING_SECRET'); return s; };
export const clientIp = (req) => String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0].trim();
