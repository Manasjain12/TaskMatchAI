import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true,
  connectionLimit: 10,
});

/**
 * Runs `work(connection)` inside a transaction. Commits on success, rolls back on any error.
 */
export async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    try { await connection.rollback(); } catch { /* ignore rollback failure */ }
    throw err;
  } finally {
    connection.release();
  }
}
