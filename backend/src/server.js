import { config } from './config.js';
import { pool } from './db.js';
import { createApp } from './app.js';

async function start() {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    const { host, port, database, user } = config.db;
    console.error(`\nCould not connect to MySQL at ${host}:${port} (database "${database}", user "${user}").`);
    console.error(`Reason: ${err.code || err.message}`);
    if (err.code === 'ER_BAD_DB_ERROR') {
      console.error('The database does not exist yet. For a FRESH setup run:  npm run db:init');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Check DB_USERNAME / DB_PASSWORD in backend/.env');
    } else {
      console.error('Make sure the MySQL service is running and the values in backend/.env are correct.');
    }
    process.exit(1);
  }

  const server = createApp().listen(config.port, () => {
    console.log(`TaskMatch AI backend running on http://localhost:${config.port}`);
  });

  const shutdown = () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
