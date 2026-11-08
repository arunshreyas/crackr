---
name: code-review
description: >-
  Rigorous code review protocol for Crackrr pull requests. Evaluates Next.js 16/React 19
  patterns, database query performance, auth isolation, test coverage, and accessibility.
  Use when reviewing pull requests or diffs.
---

# Code Review Workflow

This skill guides a structured, multi-perspective code review for pull requests and code modifications in Crackrr.

## Activation Triggers
Activate this skill whenever:
- The user asks to "review a pull request" or "review my code/diff".
- Conducting a pre-merge review before releasing.
- Assessing architectural compliance, security, and performance of changes.

---

## Step-by-Step Procedure

### Step 1: Inspect Changes & Scope
1. Obtain the current diff against `main`:
   ```bash
   git diff main...HEAD
   ```
2. Check the list of touched files:
   ```bash
   git diff --name-only main...HEAD
   ```
3. Verify changes stay within the intended scope. Ensure no unrelated formatting changes or accidental file deletions occur.

### Step 2: Multi-Angle Architecture Review
Consult the [Code Review Checklist](./references/review-checklist.md) and review against these core pillars:
1. **Next.js 16 & React 19 Standards**:
   - Are server files properly marked with `import 'server-only'`?
   - Is `'use client'` restricted only to interactive components?
   - Are route `params` and `searchParams` properly awaited?
   - Is there any invalid nesting (e.g. `<button>` inside `<button>`)?
2. **Database & Resilience Standards**:
   - Are new queries wrapped in `withDatabaseRetry` if subject to transient drops?
   - Are queries properly indexed?
   - Are user queries scoped by `userId: authCtx.profile.id`?
3. **Security Standards**:
   - Are all mutations authenticated via `requireAuthenticatedUser()`?
   - Is user input validated and sanitized?
   - Are any secrets or environment keys exposed?

### Step 3: Test Coverage & Regression Check
1. Does the PR include tests for new functionality?
2. For bug fixes: is there a regression test proving the fix?
3. Run the automated quality gate:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

### Step 4: Formulate Structured Review Feedback
Structure feedback into three clear sections:
- **Blockers (Must Fix)**: Security flaws, data isolation leaks, hydration crashes, broken builds, missing tests.
- **Improvements (Recommended)**: Performance optimizations, cleaner component abstractions, better typing.
- **Notes / Commendations**: Positive observations and architectural alignments.

---

## Quality Gates
- All automated checks pass (`lint`, `typecheck`, `test`, `build`).
- Zero data isolation vulnerabilities.
- Zero hydration hazards.
- Clean git history with meaningful commit messages.

---

## Failure Handling
- If checks fail during review, provide the exact command and terminal output indicating what failed and suggest the precise fix.
