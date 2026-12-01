# TaskMatch AI — Intelligent Matching Platform for Skilled Service Providers

A research-oriented full-stack MVP that understands customer service problems and recommends local skilled workers.

## Stack
- Frontend: React + Vite
- Backend: **Node.js + Express.js** (REST API, `mysql2` driver)
- Database: MySQL
- Matching: baseline category/distance/rating vs proposed semantic/context-aware ranking
- Authentication: demo login flow (not production-grade authentication)

## Features
- Customer and worker demo logins
- Natural-language service request analysis
- Ranked worker recommendations with match score, rating, experience and distance
- Select a worker and send a service request
- Persist requests in MySQL
- Worker inbox with Accept / Reject actions
- Accepted requests can move to In Progress and Completed
- Customer My Jobs view with request status and refresh
- Baseline vs proposed research comparison endpoint

## Project structure

```
TaskMatch_AI_NodeJS/
├── frontend/                 React + Vite app (unchanged)
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── scripts/initDb.js     creates the database from database/schema.sql
│   ├── src/
│   │   ├── server.js         entry point (checks MySQL, starts Express)
│   │   ├── app.js            middleware, routes, error handling
│   │   ├── config.js         reads backend/.env
│   │   ├── db.js             MySQL connection pool + transaction helper
│   │   ├── controllers/      Express routers (auth, ai, matching, requests)
│   │   ├── services/         business logic (auth, analyzer, matching, job requests)
│   │   ├── repositories/     SQL queries (users, workers, jobs, job requests)
│   │   ├── matching/         ranking formulas + Precision/Recall/NDCG
│   │   └── utils/
│   └── test/                 unit tests (node:test)
├── database/schema.sql
└── research/
```

## Quick start (Windows PowerShell)

Requirements: **Node.js 18 or newer** and MySQL 8.

### 1. MySQL
Make sure the MySQL80 Windows service is running and MySQL is listening on port 3306.

The database name is `kaamconnect` and the schema is **exactly the same** as before, so if you already imported `schema.sql` and seeded the demo users/workers, **do not import it again**: `schema.sql` contains DROP TABLE statements and would delete existing project data.

For a fresh database only, from the `backend` folder:

```powershell
npm run db:init
```

This creates the database, tables and demo data. It refuses to run if the `users` table already exists (use `npm run db:init -- --force` only if you really want to wipe everything). You can still use the MySQL command line instead:

```powershell
Get-Content ".\database\schema.sql" -Raw | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
```

### 2. Backend
Open PowerShell window 1:

```powershell
cd backend
npm install
copy .env.example .env      # then edit .env and set DB_PASSWORD
npm run dev                 # or: npm start
```

Backend: `http://localhost:8080` (health check: `http://localhost:8080/api/health`)

If you skip creating `.env`, the defaults are the same as the old Spring Boot setup: MySQL on `localhost:3306`, database `kaamconnect`, user `root`, password `root`.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | API port (the frontend expects 8080) |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | MySQL server |
| `DB_NAME` | `kaamconnect` | database name |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / `root` | MySQL login |
| `JWT_SECRET`, `AI_API_KEY`, `AI_API_URL` | empty | kept from the original config; not used yet |

### 3. Frontend
Open PowerShell window 2:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Tests (optional)
```powershell
cd backend
npm test
```

## Demo accounts
All demo passwords are `password`.

| Role | Email |
|---|---|
| Customer | `user@kaamconnect.local` |
| Plumber | `plumber@kaamconnect.local` |
| Electrician | `electrician@kaamconnect.local` |

The legacy email domain and database name are retained to avoid breaking your existing seeded MySQL data. The displayed product name is TaskMatch AI.

## Request workflow test
1. Log in as `user@kaamconnect.local`.
2. Describe a problem such as `My kitchen sink is leaking and I need a plumber today`.
3. Click **Find Suitable Workers**.
4. Click **Send Request** on the plumber card.
5. Select a preferred time and confirm.
6. Open **My Jobs** to see the request as `PENDING`.
7. Log out and log in as `plumber@kaamconnect.local`.
8. Open **Worker Requests**, then click **Accept Request** or **Reject**.
9. As the worker, accepted requests can be moved to **In Progress** and **Completed**.
10. Log back in as the customer and refresh **My Jobs** to see the updated status.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | demo login |
| POST | `/api/auth/register` | create a customer account |
| POST | `/api/ai/analyze` | analyse a free-text problem (category, skills, urgency) |
| POST | `/api/matching/baseline` | baseline ranking |
| POST | `/api/matching/proposed` | proposed ranking |
| POST | `/api/matching/compare` | both rankings + Precision@5 / Recall@5 / NDCG@5 |
| POST | `/api/requests` | create a job and send it to the selected worker |
| GET | `/api/requests/customer/{userId}` | customer request history |
| GET | `/api/requests/worker/{userId}` | worker inbox |
| PATCH | `/api/requests/{requestId}/status` | worker status action |
| GET | `/api/health` | health check |

Errors are returned as JSON `{ "message": "..." }`, which the frontend shows in its notice banner.

Example request body for `POST /api/requests`:

```json
{
  "userId": 1,
  "workerId": 1,
  "description": "My kitchen tap is leaking",
  "category": "Plumber",
  "problem": "My kitchen tap is leaking",
  "urgency": "HIGH",
  "requiredSkills": "tap repair, pipe repair",
  "latitude": 22.7196,
  "longitude": 75.8577,
  "preferredTime": "Today"
}
```

## Research endpoints
- `/api/matching/baseline`
- `/api/matching/proposed`
- `/api/matching/compare`

The comparison endpoint calculates Precision@5, Recall@5 and NDCG@5 when genuine ground-truth worker IDs are supplied. Do not present the synthetic seed workers or generated metrics as real-world evidence.

## Troubleshooting
- `Could not connect to MySQL ... ECONNREFUSED` — the MySQL service is not running (or wrong `DB_HOST` / `DB_PORT`).
- `ER_ACCESS_DENIED_ERROR` — wrong `DB_USERNAME` / `DB_PASSWORD` in `backend/.env`.
- `ER_BAD_DB_ERROR` — the database does not exist yet; run `npm run db:init` for a fresh setup.
- Frontend says it could not reach the backend — start the backend first and check that it prints `running on http://localhost:8080`.

## Important MVP limitations
- The supplied demo authentication is intentionally simple and does not provide production security. Before deployment, implement BCrypt password hashing, signed JWT validation, role/ownership checks on every request endpoint, input validation and rate limiting.
- Worker names and profiles in the SQL seed are synthetic demo data.
- The current analyzer is a local rule-based fallback. The optional AI API settings are retained, but this project does not claim to have activated a Gemini/LLM integration.
- The optional additional message is stored together with the problem description; the schema does not currently have a separate address field.
