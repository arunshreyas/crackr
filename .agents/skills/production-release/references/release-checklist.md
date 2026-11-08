# Crackrr Production Release Checklist

## 1. Quality & Code Health
- [ ] Working branch is rebased on latest `main`.
- [ ] `npm run lint` passes (0 errors, 0 warnings).
- [ ] `npm run typecheck` passes (0 errors).
- [ ] `npm test` passes (unit + ingest).
- [ ] `npm run test:regression` passes (all regression suites).
- [ ] `npm run build` succeeds (`next build --webpack`).

## 2. Database & Migrations
- [ ] `npx prisma validate --config prisma7.config.ts` passes.
- [ ] Pending migration SQL reviewed for safety.
- [ ] No table drops or column drops without prior deprecation.
- [ ] Migration strategy verified (deploy migrations before traffic shifts).

## 3. Environment & Configuration
- [ ] Vercel Node runtime set to 22.x.
- [ ] Production secrets set in Vercel environment settings.
- [ ] No local `.env` values or credentials committed.
- [ ] Clerk production keys active.

## 4. Release Protocol
- [ ] PR created targeting `main`.
- [ ] GitHub Actions CI checks green.
- [ ] Explicit human approval received before merge.
- [ ] Post-deploy sanity check performed on live URL.
