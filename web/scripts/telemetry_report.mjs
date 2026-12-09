// Resumen de la telemetria de partidas guardada en MongoDB (coleccion `runs`).
// Uso: MONGODB_URI=... [MONGODB_DB=...] node scripts/telemetry_report.mjs
import { MongoClient } from 'mongodb';
const uri = process.env.MONGODB_URI;
if (!uri) { console.error('Define MONGODB_URI (no se guarda en el repositorio).'); process.exit(1); }
const c = await MongoClient.connect(uri);
const db = c.db(process.env.MONGODB_DB || undefined);
const rows = await db.collection('runs').aggregate([
  { $group: { _id: { mode: '$mode', diff: '$diff' }, n: { $sum: 1 }, wins: { $sum: { $cond: ['$won', 1, 0] } }, days: { $avg: '$days' }, cure: { $avg: '$cure' }, dnaLeft: { $avg: '$dnaLeft' }, mut: { $avg: { $size: '$mutated' } } } },
  { $sort: { '_id.mode': 1, '_id.diff': 1 } },
]).toArray();
for (const r of rows) console.log(`${r._id.mode.padEnd(10)} ${r._id.diff.padEnd(7)} n=${r.n} gana=${((100 * r.wins) / r.n).toFixed(0)}% dias=${r.days.toFixed(0)} cura=${r.cure.toFixed(0)}% ADNsobra=${r.dnaLeft.toFixed(0)} mut=${r.mut.toFixed(1)}`);
const top = await db.collection('runs').aggregate([{ $unwind: '$genes' }, { $group: { _id: '$genes', n: { $sum: 1 }, wins: { $sum: { $cond: ['$won', 1, 0] } } } }, { $sort: { n: -1 } }, { $limit: 15 }]).toArray();
console.log('\ngenes mas comprados:', top.map((t) => `${t._id}(${t.n}, ${((100 * t.wins) / t.n).toFixed(0)}% gana)`).join(', '));
await c.close();
