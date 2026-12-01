import { pool } from '../db.js';

const orNull = (v) => (v === undefined ? null : v);

/** Inserts a job and returns the new id. */
export async function create(job, db = pool) {
  const [result] = await db.execute(
    `INSERT INTO jobs (user_id, worker_id, description, category, problem, urgency,
                       required_skills, latitude, longitude, preferred_time, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      job.userId, orNull(job.workerId), job.description, orNull(job.category), orNull(job.problem),
      orNull(job.urgency), orNull(job.requiredSkills), orNull(job.latitude), orNull(job.longitude),
      orNull(job.preferredTime), job.status,
    ],
  );
  return result.insertId;
}

export async function updateStatus(id, status, db = pool) {
  await db.execute('UPDATE jobs SET status = ? WHERE id = ?', [status, id]);
}
