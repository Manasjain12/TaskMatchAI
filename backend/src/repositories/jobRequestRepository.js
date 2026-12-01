import { pool } from '../db.js';

// The JSON shape (and key order) the frontend expects for a request row
const SELECT_VIEW = `
  SELECT r.id AS requestId, r.job_id AS jobId, r.status AS status, r.created_at AS createdAt,
         j.description AS description, j.category AS category, j.urgency AS urgency,
         j.required_skills AS requiredSkills, j.preferred_time AS preferredTime,
         cu.name AS customerName, cu.email AS customerEmail,
         w.id AS workerId, wu.name AS workerName, w.category AS workerCategory, w.rating AS workerRating
  FROM job_requests r
  JOIN jobs j     ON j.id = r.job_id
  JOIN users cu   ON cu.id = j.user_id
  JOIN workers w  ON w.id = r.worker_id
  JOIN users wu   ON wu.id = w.user_id`;

/** Inserts a PENDING request for a job and returns the new id. */
export async function create(jobId, workerId, db = pool) {
  const [result] = await db.execute(
    "INSERT INTO job_requests (job_id, worker_id, status) VALUES (?, ?, 'PENDING')",
    [jobId, workerId],
  );
  return result.insertId;
}

/** Bare request row (ids + status) used before updating. */
export async function findById(id, db = pool) {
  const [rows] = await db.execute(
    'SELECT id, job_id AS jobId, worker_id AS workerId, status FROM job_requests WHERE id = ?',
    [id],
  );
  return rows[0] ?? null;
}

export async function findViewById(id, db = pool) {
  const [rows] = await db.execute(`${SELECT_VIEW} WHERE r.id = ?`, [id]);
  return rows[0] ?? null;
}

/** Requests sent by a customer (user id), newest first. */
export async function findCustomerViews(userId, db = pool) {
  const [rows] = await db.execute(`${SELECT_VIEW} WHERE j.user_id = ? ORDER BY r.id DESC`, [userId]);
  return rows;
}

/** Requests received by a worker (the worker's USER id), newest first. */
export async function findWorkerViews(userId, db = pool) {
  const [rows] = await db.execute(`${SELECT_VIEW} WHERE w.user_id = ? ORDER BY r.id DESC`, [userId]);
  return rows;
}

export async function updateStatus(id, status, db = pool) {
  await db.execute('UPDATE job_requests SET status = ? WHERE id = ?', [status, id]);
}
