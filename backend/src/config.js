import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
// Load backend/.env regardless of the directory the server is started from
dotenv.config({ path: path.resolve(here, '../.env') });

const num = (value, fallback) =>
  value === undefined || value === '' || Number.isNaN(Number(value)) ? fallback : Number(value);

export const config = {
  port: num(process.env.PORT, 8080),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USERNAME || 'root',
    // Same default as the old Spring Boot application.properties
    password: process.env.DB_PASSWORD ?? 'root',
    database: process.env.DB_NAME || 'kaamconnect',
  },
  // Retained from the original configuration; the demo auth and rule-based analyzer don't use them yet
  jwtSecret: process.env.JWT_SECRET || 'kaamconnect-demo-secret-change-me',
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    apiUrl: process.env.AI_API_URL || '',
  },
};
