---
name: debugging
description: >-
  Systematic root-cause debugging procedure for Crackrr production issues, hydration
  mismatches, database timeouts, KaTeX rendering errors, and auth failures. Use when
  diagnosing bugs, errors, or unexpected behaviors.
---

# Production Issue & Bug Debugging Workflow

This skill provides a structured methodology to diagnose, isolate, reproduce, fix, and verify bugs and regressions across the Crackrr platform.

## Activation Triggers
Activate this skill whenever:
- The user reports an error, bug, hydration mismatch, or broken component.
- An automated test or build fails unexpectedly.
- Diagnosing database connection timeouts or Clerk auth rejections.
- Executing the "Debugging a production issue" workflow.

---

## Step-by-Step Procedure

### Step 1: Triage & Classification
1. Identify the subsystem involved:
   - **Frontend / React 19**: Hydration mismatches, DOM nesting errors, KaTeX crashes, client state issues.
   - **Server / Next.js 16**: Route parameter async errors, missing `'server-only'`, Server Action return errors.
   - **Database / Prisma 7**: Connection pool exhaustion, transient socket drops (`P1001`), migration mismatches.
   - **Authentication / Clerk**: `UNAUTHORIZED`, `ONBOARDING_REQUIRED`, missing route matcher in `proxy.ts`.
2. Consult the [Common Issues Reference](./references/common-issues.md) for quick diagnosis patterns.

### Step 2: Codebase & Log Inspection
1. Inspect the relevant stack trace or error log.
2. Examine the specific lines in the codebase using `read_file`.
3. Check recent git history on the affected files:
   ```bash
   git log -n 5 --oneline -- <path/to/file>
   ```

### Step 3: Reproduce with a Minimal Test
1. Before altering code, write a minimal failing test in `tests/unit/` or `tests/regression/` reproducing the bug.
2. Run the test to confirm failure:
   ```bash
   npx tsx --test <path/to/failing-test.ts>
   ```

### Step 4: Implement Minimal Root-Cause Fix
1. Apply the most targeted fix to eliminate the root cause.
2. Avoid modifying unrelated code, refactoring unneeded files, or altering package dependencies.
3. If the bug was caused by a transient database error, apply `withDatabaseRetry(...)`.
4. If caused by malformed LaTeX or HTML markup, apply the normalization pipeline in `lib/server/questions`.

### Step 5: Verification & Regression Proof
1. Re-run the reproducing test to confirm it now passes:
   ```bash
   npx tsx --test <path/to/failing-test.ts>
   ```
2. Run the full regression and unit test suite:
   ```bash
   npm run test:all
   ```
3. Run static checks and production build:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```

---

## Quality Gates
- Reproducing test exists and passes.
- Zero regressions across existing suites (`npm test` passes).
- TypeScript compiles cleanly without errors.
- No debug `console.log` statements or temporary bypasses left in source code.

---

## Failure Handling
- **Cannot reproduce**: Check whether the issue requires specific user state (e.g., `onboardingCompleted: false`, level > 10 XP scaling, specific browser viewport).
- **Fix breaks other tests**: Inspect the broken tests. Do not alter test expectations without verifying if they represent intended system invariants.
