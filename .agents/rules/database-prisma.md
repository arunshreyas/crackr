---
trigger: glob
globs: "prisma/**, **/lib/server/db/**, **/lib/services/**, **/prisma7.config.ts"
---

# Database & Prisma 7 Constraints

These rules govern database access, connection management, schema modeling, and migrations.

## 1. Prisma 7 & Driver Adapter
- Crackrr uses Prisma 7 with the PostgreSQL driver adapter (`@prisma/adapter-pg` over `pg.Pool`).
- Always import the initialized client from `@/lib/server/db` or `@/lib/prisma`. Do not instantiate `new PrismaClient()` in application routes.
- Configuration is declared in `prisma7.config.ts` using `defineConfig` from `prisma/config`.

## 2. Connection Resilience & Pooling
- `pg.Pool` is configured with bounded parameters:
  - `connectionTimeoutMillis: 5000` (prevents indefinite request hangs)
  - `idleTimeoutMillis: 30000`
  - `max: 10`
  - `keepAlive: true`
  - Idle error listener (`pool.on('error')`) must be preserved to prevent uncaught socket drops.
- Wrap critical or transient-failure-prone database queries with `withDatabaseRetry(...)` from `@/lib/server/db/resilience`. Handled errors include:
  - Prisma `P1001` (Cannot reach database server)
  - PostgreSQL `57P01` (admin_shutdown)
  - Connection reset/socket drop (`ECONNRESET`, `ETIMEDOUT`, `EPIPE`)

## 3. Schema Design & Invariants
- Primary keys must use `cuid()` format (`@id @default(cuid())`).
- All user-owned models (`QuizSession`, `QuizAnswer`, `XPTransaction`, `RevisionNote`, `RevisionRecord`) must have a foreign key to `UserProfile` with `onDelete: Cascade`.
- Indexes (`@@index`) must be defined for frequent filter and sort fields (e.g. `userId`, `subject`, `conceptKey`, `status`).
- Enforce unique constraints (`@@unique`) to prevent duplicate data:
  - `QuizAnswer`: `@@unique([sessionId, questionId])`
  - `RevisionNote`: `@@unique([userId, questionId])`
  - `RevisionRecord`: `@@unique([userId, conceptKey])`

## 4. Migration & Safety Rules
- **Non-Destructive Operations**: Never run `prisma migrate reset` or `prisma db push --force-reset` on shared, staging, or production databases.
- **Migration Generation**: Always generate named migrations via `npx prisma migrate dev --name <migration_name>` during development.
- **Review SQL**: Always inspect generated `.sql` files before committing. Check for table drops, column drops, or unindexed foreign keys.
- **Postinstall Hook**: Ensure `postinstall` runs `XDG_CACHE_HOME=/tmp/cache prisma generate` cleanly without network dependencies.
