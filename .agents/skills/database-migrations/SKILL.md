---
name: database-migrations
description: >-
  Safe procedure for evolving Crackrr's PostgreSQL schema using Prisma 7, creating migrations,
  verifying indexes, and applying schema changes without downtime or data loss. Use when
  altering schema.prisma or running database migrations.
---

# Database Migration Workflow

This skill outlines the strict, non-destructive workflow for evolving Crackrr's PostgreSQL database schema using Prisma 7.

## Activation Triggers
Activate this skill whenever:
- Adding, altering, or removing fields or models in [prisma/schema.prisma](../../../prisma/schema.prisma).
- Generating new Prisma migrations with Prisma 7 CLI.
- Reviewing or applying database changes.
- Updating indexes or foreign key relationships.

---

## Step-by-Step Procedure

### Step 1: Schema Invariant Check
1. Read [prisma/schema.prisma](../../../prisma/schema.prisma).
2. Check existing models: `UserProfile`, `Question`, `QuestionOption`, `QuizSession`, `QuizAnswer`, `XPTransaction`, `Achievement`, `UserAchievement`, `RevisionNote`, `RevisionRecord`.
3. Invariant rules:
   - All IDs must use `@id @default(cuid())`.
   - User relations must specify `onDelete: Cascade`.
   - Index frequent query patterns (`@@index([userId])`, `@@index([conceptKey])`, etc.).
   - Unique constraints must protect deduplication (`@@unique([userId, questionId])`, etc.).
4. Validate schema syntax without touching database:
   ```bash
   npx prisma validate --config prisma7.config.ts
   ```

### Step 2: Generate Named Migration (Create Only)
1. Generate the SQL migration without immediately executing it against a live database:
   ```bash
   npx prisma migrate dev --name <descriptive_snake_case_name> --create-only
   ```
2. Locate the new migration file inside `prisma/migrations/<timestamp>_<name>/migration.sql`.

### Step 3: Inspect Generated SQL
1. Open and thoroughly review the generated `.sql` file.
2. Check against the [Migration Safety Checklist](./references/migration-safety.md):
   - **NO `DROP TABLE`** on populated tables.
   - **NO `DROP COLUMN`** without prior deprecation phase.
   - Adding non-null columns must include a `@default(...)`.
   - Adding unique indexes on existing tables must handle potential duplicate rows.

### Step 4: Local Application & Client Generation
1. Apply the migration in the local development environment:
   ```bash
   npx prisma migrate dev
   ```
2. Regenerate the Prisma Client using the project's postinstall command:
   ```bash
   XDG_CACHE_HOME=/tmp/cache npx prisma generate
   ```

### Step 5: Verification & Regression Tests
1. Run static checks to ensure TypeScript types match new client models:
   ```bash
   npm run typecheck
   ```
2. Run database resilience and regression tests:
   ```bash
   npm run test:unit
   npm run test:regression
   ```

---

## Quality Gates
- Prisma schema validates cleanly (`npx prisma validate`).
- Generated SQL contains zero unapproved destructive operations.
- `npm run typecheck` passes with the regenerated Prisma client.
- All regression and unit test suites pass (`npm test`).

---

## Failure Handling
- **Drift detected**: If Prisma reports database drift, NEVER run `prisma migrate reset` automatically. Stop, inspect drift details, and consult the human developer.
- **Migration locks**: If a migration hangs, check for long-running transactions holding table locks.
- **Client type mismatch**: Re-run `XDG_CACHE_HOME=/tmp/cache npx prisma generate` and verify `node_modules/@prisma/client`.
