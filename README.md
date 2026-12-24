# Task Management Backend

A REST API for a support/task-ticketing system, built with Express and TypeScript. Users can raise support tasks (tickets) with file attachments, track them, and update or delete their own tasks; admins can view, search, filter, and update the status of all tasks across users.

## Use Cases

- **Account management** — users sign up and log in with email/password, and stay signed in via secure, auto-rotating refresh tokens.
- **Raising support tasks** — a user creates a task with a title and optionally attaches up to 5 files (images or PDFs) as supporting evidence (e.g. screenshots of a bug).
- **Tracking personal tasks** — a user lists their own tasks (paginated), views a single task with its attachments, edits a task's title, adds more attachments later, or deletes a task.
- **Admin oversight** — an admin lists all tasks across every user, searches/filters by title or status, and moves a task through its lifecycle: `OPEN` → `IN_PROGRESS` → `RESOLVED`.
- **Health checking** — a lightweight endpoint for uptime/monitoring checks.

## Features

- **JWT authentication** with short-lived access tokens and long-lived, HTTP-only cookie refresh tokens.
- **Refresh token rotation with reuse detection** — refresh tokens are single-use and tied to a "family" in Redis; if a used/old token is replayed, the entire session family is revoked (protects against token theft).
- **Role-based access control** — `USER` and `ADMIN` roles, with admin-only routes guarded by middleware.
- **File attachments via Cloudinary** — images and PDFs are streamed to Cloudinary (not stored on disk); uploads are rolled back if the surrounding task transaction fails.
- **Transactional task + attachment writes** — task creation and attachment uploads run inside a Postgres transaction, with automatic Cloudinary cleanup on failure.
- **Redis-backed rate limiting** — separate limits for login (per-IP and per-email), signup, token refresh, and general user/admin API traffic, with `Retry-After` responses on 429.
- **Pagination** — consistent `page` / `limit` / `total` / `totalPages` shape across user and admin task listings.
- **Admin search & filter** — search tasks by title and filter by status.
- **Case-insensitive, unique emails** enforced at the database level.
- **Structured logging** with Pino, including per-request HTTP logs.
- **Centralized error handling** via a custom `AppError` class and an Express error-handling middleware, plus a 404 handler for unknown routes.
- **SQL migration runner** — plain `.sql` migration files tracked in a `migrations` table, applied in order on demand.
- **Dockerized dependencies** — Postgres and Redis run via `docker-compose` for local development.

## Tech Stack

**Runtime & Language**
- Node.js
- TypeScript

**Web Framework**
- Express 5

**Database & Caching**
- PostgreSQL (via `pg`), plain SQL migrations
- Redis (via `ioredis`), used for refresh-token sessions and rate limiting
- `rate-limiter-flexible` for Redis-backed rate limiting
- `bullmq` for background job queueing

**Auth & Security**
- `jsonwebtoken` for access tokens
- `bcryptjs` for password hashing
- `google-auth-library` (Google sign-in support)
- `cookie-parser` for HTTP-only refresh-token cookies
- `cors`

**File Storage**
- `cloudinary` for attachment storage (images and PDFs)
- `multer` for in-memory multipart file handling

**Logging**
- `pino`, `pino-http`, `pino-pretty`

**Tooling**
- `tsx` for running TypeScript directly in development
- `tsc` for production builds
- Docker Compose for local Postgres and Redis

## Project Structure

```
src/
├── app.ts                  # Express app setup (middleware, routes)
├── server.ts                # Entry point — starts the HTTP server
├── config/                  # Env loading, rate-limit config
├── errors/                  # AppError class
├── lib/                     # db pool, redis client, jwt, cloudinary, refresh-token logic, logger
├── middlewares/              # auth, admin guard, rate limiting, uploads, error handling
├── repositories/             # Raw SQL data access (auth, user tasks, admin tasks)
├── routes/                   # Express routers (auth, user tasks, admin tasks, health)
├── services/                  # Business logic
├── scripts/                   # migrate.ts — runs pending SQL migrations
├── types/                     # Shared TypeScript types
└── utils/                     # Pagination helpers
migrations/                    # Ordered .sql migration files
```

## API Overview

**Auth** — `/api/auth`
| Method | Path | Description |
|---|---|---|
| POST | `/signUp` | Register with email + password |
| POST | `/login` | Log in, returns access token + sets refresh-token cookie |
| POST | `/refresh-token` | Rotate the refresh token, issue a new access token |
| POST | `/logout` | Revoke the current refresh token |
| GET | `/me` | Get the authenticated user's profile |

**User Tasks** — `/api/task` (requires authentication)
| Method | Path | Description |
|---|---|---|
| POST | `/` | Create a task, with optional file attachments |
| GET | `/` | List the authenticated user's tasks (paginated) |
| GET | `/:taskId` | Get a single task with its attachments |
| PATCH | `/:taskId` | Update a task's title |
| DELETE | `/:taskId` | Delete a task and its Cloudinary attachments |
| POST | `/:taskId/attachments` | Add more attachments to an existing task |

**Admin Tasks** — `/api/admin/task` (requires authentication + `ADMIN` role)
| Method | Path | Description |
|---|---|---|
| GET | `/` | List all tasks, with search and status filter (paginated) |
| PATCH | `/:taskId/status` | Update a task's status (`OPEN`, `IN_PROGRESS`, `RESOLVED`) |

**Health** — `GET /api/health` (uptime check)

## Getting Started

### Prerequisites
- Node.js
- Docker (for Postgres and Redis)
- A Cloudinary account (for file attachments)

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the example environment file and fill in the values:
   ```bash
   cp .env.example .env
   ```
   Required variables: `DATABASE_URL`, `JWT_SECRET`, `JWT_SECRET_TOKEN_EXPIRES_IN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Optional: `PORT`, `NODE_ENV`, `LOG_LEVEL`, `CORS_ORIGINS`, `REDIS_URL`, `REFRESH_TOKEN_EXPIRES_IN_DAYS`.

3. Start Postgres and Redis:
   ```bash
   npm run docker:up
   ```

4. Run database migrations:
   ```bash
   npm run migrate
   ```

5. Start the dev server:
   ```bash
   npm run dev
   ```

### Other Scripts

```bash
npm run build         # Compile TypeScript to dist/
npm run start         # Run the compiled server
npm run docker:down   # Stop Postgres and Redis containers
npm run worker        # Run the Cloudinary cleanup background worker
```

## Security Notes

- Refresh tokens are stored only as HTTP-only, `SameSite=Strict` cookies, scoped to `/api/auth`.
- Refresh token reuse (a replayed/old token) revokes the entire session family, signing out both the legitimate user and any attacker.
- Passwords are hashed with bcrypt before storage; emails are matched case-insensitively and enforced unique at the database level.
- All sensitive endpoints are rate-limited per IP and/or per user via Redis.
