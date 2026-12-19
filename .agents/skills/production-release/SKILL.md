---
name: production-release
description: >-
  Deployment and release orchestration procedure for Crackrr. Enforces quality gates,
  migration safety, Webpack build verification, and Vercel release coordination. Use when
  preparing or verifying a production release.
---

# Production Release Workflow

This skill outlines the strict, safe release verification and deployment orchestration process for Crackrr.

## Activation Triggers
Activate this skill whenever:
- The user requests to "prepare a production release" or "deploy to production".
- Performing final quality verification before merging to `main`.
- Validating database migrations for staging or production.
- Reviewing release readiness against CI and Vercel criteria.

---

## Step-by-Step Procedure

### Phase 1: Pre-Release Quality Audit
Run the full local verification sequence on the release branch:
```bash
# 1. Verify linting
npm run lint

# 2. Verify TypeScript type safety
npm run typecheck

# 3. Run the complete automated test suite
npm run test:all

# 4. Verify Next.js production build using Webpack
npm run build
```
Every step must exit with code 0. Zero failures are tolerated.

### Phase 2: Database Migration Readiness Check
1. Inspect pending migrations in `prisma/migrations/`:
   ```bash
   npx prisma migrate status --config prisma7.config.ts
   ```
2. Verify all pending migrations are non-destructive (no `DROP TABLE` or unbacked `DROP COLUMN`).
3. Ensure the migration can be safely applied to PostgreSQL before application traffic hits new schemas.

### Phase 3: Environment & Deployment Verification
1. Consult the [Production Release Checklist](./references/release-checklist.md).
2. Confirm Vercel production settings:
   - Node version: `22.x`
   - Production branch: `main`
   - Build command: `next build --webpack`
   - Postinstall command: `XDG_CACHE_HOME=/tmp/cache prisma generate`
3. Verify that environment variables (`DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) are configured in Vercel.

### Phase 4: Release Pull Request & Merging
1. Open a Pull Request targeting `main`.
2. Verify all GitHub Actions checks pass in the PR:
   - Lint, typecheck, tests, build (`ci.yml`).
3. Do NOT merge automatically. Provide the PR link and status summary to the developer for final human approval.

### Phase 5: Post-Release Sanity Checks
1. Following merge to `main`, observe the Vercel deployment logs.
2. Verify primary health indicators:
   - Public landing page (`/`) loads with 200 OK.
   - Clerk authentication flow (`/sign-in`) renders correctly.
   - Database queries respond within normal latency thresholds.

---

## Quality Gates
- `npm run lint`: 0 errors.
- `npm run typecheck`: 0 errors.
- `npm run test:all`: 100% pass rate.
- `npm run build`: Webpack production build succeeds.
- Zero destructive database operations.
- Explicit human approval obtained before merging to `main`.

---

## Failure Handling
- **Build failure on Vercel**: Compare local build log with Vercel build log. Ensure Node version matches (Node 22) and Webpack flag is present (`next build --webpack`).
- **Post-deployment error**: If critical issues occur, execute immediate rollback via the Vercel deployment dashboard (instant instant rollback to previous deployment).
