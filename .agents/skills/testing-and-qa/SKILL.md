---
name: testing-and-qa
description: >-
  Comprehensive quality assurance runbook for Crackrr covering pure unit tests, JEE question
  ingestion validation, regression suites, and build verification. Use when running a full
  QA audit or validating pull requests.
---

# Testing & Quality Assurance Workflow

This skill guides the execution of Crackrr's multi-tier automated testing infrastructure, regression verification, and full QA audits.

## Activation Triggers
Activate this skill whenever:
- Executing a "full QA audit".
- Verifying code changes before a release or PR review.
- Adding new unit tests or regression tests.
- Investigating test failures or pipeline errors.

---

## Step-by-Step Procedure

### Stage 1: Static Code Verification
Run ESLint and TypeScript checks:
```bash
# Verify code formatting and lint rules
npm run lint

# Verify type safety across the entire repository
npm run typecheck
```

### Stage 2: Pure Unit Test Suite
Execute the pure unit test suite covering gamification math, spaced repetition scheduling, payload validation, KaTeX parsing, and SEO schemas:
```bash
npm run test:unit
```
Review the [QA Test Matrix](./references/qa-matrix.md) to understand suite coverage.

### Stage 3: Data Ingestion Validation
Run the JEE PYQ ingestion validation suite to ensure schema integrity and LaTeX formatting of exam questions:
```bash
npm run test:ingest
```

### Stage 4: Regression & Concurrency Suite
Run the regression test suite covering multi-tenant auth isolation, concurrent form tabs, notes database interactions, and Prisma network failure resilience:
```bash
npm run test:regression
```

### Stage 5: Combined Test Run
Execute the combined automated test suites:
```bash
# Standard pre-commit suite (unit + ingest)
npm test

# Complete automated suite (unit + ingest + regression)
npm run test:all
```

### Stage 6: Production Build Verification
Verify that Next.js produces an optimized production bundle with Webpack:
```bash
npm run build
```

---

## Quality Gates
- `npm run lint`: 0 errors.
- `npm run typecheck`: 0 errors.
- `npm run test:unit`: 100% passing tests.
- `npm run test:ingest`: 100% passing tests (10/10 assertions pass).
- `npm run test:regression`: All regression suites pass.
- `npm run build`: Webpack build terminates with exit code 0.

---

## Failure Handling
- **Unit test failure**: Inspect the failing assertion and the diff between expected and received values.
- **Ingestion test failure**: Check regex rules, Unicode symbols, and content hashing in `scripts/ingest/jee/`.
- **Regression test failure**: Check auth mocking in `tests/test-helper.ts` and verify database resilience handlers.
- **Build failure**: Inspect Webpack output for missing `'server-only'` boundary leaks or unawaited route params.
