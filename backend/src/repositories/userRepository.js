import { pool } from '../db.js';

const COLUMNS = 'id, name, email, password, role, latitude, longitude';

export async function findById(id, db = pool) {
  const [rows] = await db.execute(`SELECT ${COLUMNS} FROM users WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

export async function findByEmail(email, db = pool) {
  const [rows] = await db.execute(`SELECT ${COLUMNS} FROM users WHERE email = ?`, [email]);
  return rows[0] ?? null;
}

/** Inserts a user and returns the new id. */
export async function create({ name, email, password, role, latitude, longitude }, db = pool) {
  const [result] = await db.execute(
    'INSERT INTO users (name, email, password, role, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, password, role, latitude, longitude],
  );
  return result.insertId;
}
