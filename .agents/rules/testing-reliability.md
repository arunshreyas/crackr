---
trigger: glob
globs: "tests/**, scripts/**, **/*.test.ts"
---

# Testing & Reliability Rules

These rules govern test authoring, test execution, test isolation, and test quality gates in Crackrr.

## 1. Test Harness & Execution
- Crackrr uses the Node.js native test runner executed via `tsx` (`tsx --test`).
- **Test Categories**:
  - `tests/unit/*.test.ts`: Pure unit tests verifying business logic, gamification scoring, SEO schemas, KaTeX normalization, and spaced repetition scheduling. Run with `npm run test:unit`.
  - `scripts/ingest/jee/__tests__/validate.test.ts`: Question ingestion schema and formatting validation. Run with `npm run test:ingest`.
  - `tests/regression/*.test.ts`: Regression suites verifying auth isolation, route protections, concurrent operations, and database network recovery. Run with `npm run test:regression`.
- Run the full suite with `npm run test:all`.

## 2. Test Isolation & Determinism
- **No Shared Mutable State**: Tests must be completely independent. Reset fixtures before each test run.
- **No Production Database Dependency in Unit Tests**: Unit tests must execute in-memory with deterministic inputs and zero network dependencies.
- **Mocking Database & Auth**: In unit tests, mock Prisma and Clerk using `tests/test-helper.ts` or standalone module mocks. Never call a live PostgreSQL instance in CI.
- **Deterministic Clocks**: When testing spaced repetition due dates or streak expirations, use deterministic mock dates (`Date.now()` fixtures).

## 3. Reliability & Regression Standards
- **Zero Flake Tolerance**: A test that fails intermittently must be addressed immediately before merging.
- **Bug Fix Protocol**: Whenever fixing a bug or regression (e.g. KaTeX delimiter bug, DOM hydration mismatch, or auth leak), a regression test reproducing the exact failure MUST be added to `tests/unit/` or `tests/regression/`.
- **Quality Gates**: All tests must pass cleanly (`exit code 0`) before committing code or opening a pull request.
