# Crackrr AI-Assisted Development Workflows

This document details the standard operational workflows for Crackrr using the Antigravity Skills and Specialist Agents system.

---

## 1. Workflow: Starting a Feature
**Primary Skill**: `feature-development`
**Participating Agents**: Lead Architect, Frontend Engineer, Backend Engineer, QA Engineer

### Execution Sequence
1. **Scope & Architecture**:
   - The user requests a new feature.
   - Activate the `feature-development` skill.
   - Lead Architect analyzes requirements against [AGENTS.md](../AGENTS.md) and [schema.prisma](../prisma/schema.prisma).
   - Lead Architect outputs task decomposition and assigns roles (Frontend vs Backend).
2. **Branch Creation**:
   ```bash
   git switch main && git pull --ff-only
   git switch -c feat/<feature-name>
   ```
3. **Implementation**:
   - Backend Engineer authors database changes, domain services in `lib/server/`, and Server Actions in `app/actions/`.
   - Frontend Engineer authors React 19 Server Components and Client Components with Tailwind CSS v4 and KaTeX formatting.
   - Ensure `'server-only'` boundary is maintained.
4. **Verification**:
   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```

---

## 2. Workflow: Debugging a Production Issue
**Primary Skill**: `debugging`
**Participating Agents**: QA Engineer, Backend Engineer, Frontend Engineer

### Execution Sequence
1. **Triage & Classification**:
   - Activate the `debugging` skill.
   - Inspect error trace, category (React 19 hydration, Prisma P1001, Clerk auth, KaTeX syntax).
2. **Reproduction Test**:
   - QA Engineer writes a minimal failing unit test in `tests/unit/` or regression test in `tests/regression/`.
   - Verify that test fails on current code (`npx tsx --test <test_file>`).
3. **Root-Cause Fix**:
   - Responsible engineer (Frontend or Backend) applies targeted fix.
4. **Verification & Proof**:
   - Re-run failing test to prove resolution.
   - Run `npm test` and `npm run test:regression` to verify zero regressions.

---

## 3. Workflow: Running a Full QA Audit
**Primary Skill**: `testing-and-qa`
**Participating Agents**: QA Engineer, Security Reviewer

### Execution Sequence
1. **Static Health Check**:
   ```bash
   npm run lint
   npm run typecheck
   ```
2. **Unit Test Execution**:
   ```bash
   npm run test:unit
   ```
3. **Data Ingestion Verification**:
   ```bash
   npm run test:ingest
   ```
4. **Regression & Concurrency Testing**:
   ```bash
   npm run test:regression
   ```
5. **Full Suite & Production Build**:
   ```bash
   npm run test:all
   npm run build
   ```
6. **Audit Report**:
   - QA Engineer synthesizes results, test pass counts, timing, and highlights any flakiness or performance degradations.

---

## 4. Workflow: Reviewing a Pull Request
**Primary Skill**: `code-review`
**Participating Agents**: Lead Architect, Security Reviewer

### Execution Sequence
1. **Diff Inspection**:
   ```bash
   git diff main...HEAD
   git diff --name-only main...HEAD
   ```
2. **Security & Boundary Audit**:
   - Security Reviewer checks `proxy.ts`, Server Actions, and Prisma queries for `userId` filtering.
   - Confirm no `.env` or credentials committed.
3. **Architecture & React 19 Audit**:
   - Lead Architect inspects Server Component boundaries and hydration invariants (no nested buttons).
4. **Automated Verification**:
   ```bash
   npm run lint && npm run typecheck && npm test
   ```
5. **Structured Feedback**:
   - Provide feedback categorized into: Blockers, Improvements, Notes.

---

## 5. Workflow: Preparing a Production Release
**Primary Skill**: `production-release`
**Participating Agents**: Lead Architect, QA Engineer, Backend Engineer

### Execution Sequence
1. **Pre-Release Quality Gates**:
   - Run `npm run lint`, `npm run typecheck`, `npm run test:all`, `npm run build`.
   - All 4 checks must pass cleanly.
2. **Database Migration Safety Check**:
   - Run `npx prisma migrate status --config prisma7.config.ts`.
   - Backend Engineer audits SQL for non-destructive operations.
3. **Vercel Readiness**:
   - Confirm Node 22 runtime, `next build --webpack`, placeholder credentials in CI, and live secrets in Vercel.
4. **Release PR & Human Approval**:
   - Open PR targeting `main`.
   - Verify GitHub Actions CI (`ci.yml`) is green.
   - **Require explicit human approval** before merging into `main`.
5. **Post-Release Sanity Check**:
   - Verify live production URL and monitor Vercel logs.
