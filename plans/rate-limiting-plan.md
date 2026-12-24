# Rate Limiting Plan

## Context
Auth endpoints (`/api/auth/login`, `/signUp`, `/refresh-token`) and the general API currently have
no rate limiting at all. Since the app already runs with Redis (`src/lib/redis.ts`, used today only
for refresh tokens), Redis-backed rate limiting is the natural choice: counters must be shared across
all Node instances/processes, which an in-memory limiter can't do.

## Library
- **`rate-limiter-flexible`** with its `RedisInsurance`/`RateLimiterRedis` store, reusing the existing
  `ioredis` client from `src/lib/redis.ts`.
- Sliding/rolling window behavior (not naive fixed-window) to avoid the classic "2x burst at the
  window boundary" issue.

## New files
- `src/config/rateLimits.ts` — plain config object with points/duration per limiter (see table below),
  so limits are defined in one place and easy to tune per environment later.
- `src/middlewares/rateLimit.middleware.ts` — exports one Express middleware factory per limiter,
  each backed by a `RateLimiterRedis` instance keyed as described below. On rejection, responds
  `429` with `{ error: "Too many requests", retryAfterSeconds }` and a `Retry-After` header.

## Limiters and keys

| Limiter | Applies to | Key | Limit |
|---|---|---|---|
| `loginLimiter` | `POST /api/auth/login` | `ip:<ip>` **and** `email:<body.email>` (both checked, stricter wins) | 5 attempts / 15 min |
| `signupLimiter` | `POST /api/auth/signUp` | `ip:<ip>` | 5 / hour |
| `refreshLimiter` | `POST /api/auth/refresh-token` | `ip:<ip>` (no user id available pre-verify) | 20 / 15 min |
| `userApiLimiter` | all authenticated `/api/task/*` routes | `user:<req.user.userId>` | 200 req / min |
| `adminApiLimiter` | all `/api/admin/task/*` routes | `user:<req.user.userId>` | 400 req / min |

Login is checked against both keys so a distributed attack against one account (many IPs) and a
single-IP credential-stuffing attempt are both caught; whichever limiter trips first blocks the request.

## Wiring
- Apply `loginLimiter`, `signupLimiter`, `refreshLimiter` directly in `src/routes/auth.routes.ts`,
  placed before the existing route handlers (no change to `auth.services.ts`/`auth.repository.ts`).
- Apply `userApiLimiter` as a router-level middleware in `src/routes/user.task.routes.ts`, after
  `authenticate` (so `req.user` is populated for the key).
- Apply `adminApiLimiter` the same way in `src/routes/admin.task.routes.ts`, after
  `authenticate` + `requireAdmin`.

## Out of scope for this pass
- Per-endpoint fine-tuning beyond the table above (can be revisited once real traffic patterns exist).
- Rate limiting the future upload endpoints — covered separately in `uploads-plan.md`, since that
  plan introduces the routes this would attach to.

## Verification
- Manually hammer `POST /api/auth/login` with bad credentials >5 times in 15 min from the same IP/email
  and confirm a `429` with `Retry-After`.
- Confirm normal task CRUD usage (a few requests/sec) is unaffected.
- Restart the server mid-window and confirm counters persist (proving Redis, not memory, is backing it).
