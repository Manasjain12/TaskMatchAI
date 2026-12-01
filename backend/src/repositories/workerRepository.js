import { pool } from '../db.js';

const SELECT_WORKER = `
  SELECT w.id, w.user_id AS userId, u.name, w.category, w.bio,
         w.experience_years AS experienceYears, w.rating, w.completed_jobs AS completedJobs,
         w.available, w.service_radius_km AS serviceRadiusKm, w.latitude, w.longitude, w.verified
  FROM workers w
  JOIN users u ON u.id = w.user_id`;

// MySQL returns BOOLEAN (tinyint) columns as 0/1 and BIT(1) columns as a Buffer - normalise to real booleans
const asBool = (v) => (Buffer.isBuffer(v) ? v.length > 0 && v[v.length - 1] === 1 : Boolean(v));
const toWorker = (row) => ({ ...row, available: asBool(row.available), verified: asBool(row.verified) });

export async function findById(id, db = pool) {
  const [rows] = await db.execute(`${SELECT_WORKER} WHERE w.id = ?`, [id]);
  return rows[0] ? toWorker(rows[0]) : null;
}

export async function findAll(db = pool) {
  const [rows] = await db.execute(`${SELECT_WORKER} ORDER BY w.id`);
  return rows.map(toWorker);
}

export async function setAvailable(id, available, db = pool) {
  await db.execute('UPDATE workers SET available = ? WHERE id = ?', [available ? 1 : 0, id]);
}
