// Creates the database and loads database/schema.sql (tables + demo users/workers).
//
//   npm run db:init            -> only runs if the database has no "users" table yet
//   npm run db:init -- --force -> runs anyway (schema.sql DROPS and recreates all tables!)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from '../src/config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, '../../database/schema.sql');
const force = process.argv.includes('--force');
const dbName = config.db.database;

if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
  console.error(`Invalid DB_NAME "${dbName}" (use letters, digits and underscores only).`);
  process.exit(1);
}

// schema.sql hard-codes the database name `kaamconnect`; honour DB_NAME instead
const sql = fs.readFileSync(schemaPath, 'utf8')
  .replace(/^(CREATE DATABASE IF NOT EXISTS|USE)\s+kaamconnect\s*;/gm, `$1 \`${dbName}\`;`);

const connection = await mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  multipleStatements: true,
});

try {
  const [rows] = await connection.query(
    "SELECT COUNT(*) AS c FROM information_schema.tables WHERE table_schema = ? AND table_name = 'users'",
    [dbName],
  );
  if (rows[0].c > 0 && !force) {
    console.log(`Database "${dbName}" already has tables, so nothing was changed.`);
    console.log('schema.sql DROPS all tables first. To wipe and recreate everything, run: npm run db:init -- --force');
  } else {
    await connection.query(sql);
    console.log(`Database "${dbName}" is ready (tables created, demo users and workers inserted).`);
  }
} catch (err) {
  console.error('Database setup failed:', err.code || err.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
