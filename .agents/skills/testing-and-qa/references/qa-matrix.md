# Crackrr QA Test Matrix

This document maps all automated test suites to the underlying domain features in Crackrr.

## 1. Unit Tests (`tests/unit/`)
Command: `npm run test:unit`

| Test File | Subsystem Covered | Critical Invariants |
| :--- | :--- | :--- |
| `auth-security.test.ts` | Auth Gateways | Rejection of unauthenticated server actions (`UNAUTHORIZED`). |
| `gamification.test.ts` | XP & Streaks | Level-scaled XP (positive rewards, level 4+ penalties, streak bounds). |
| `payload-validation.test.ts` | API Routes & Settings | Rejection of invalid payloads, 405 Method Not Allowed on POST /api/*. |
| `practice-markup.test.ts` | DOM Invariants | Strict prohibition of `<button>` nested in `<button>` in PracticeContainer. |
| `revision-prioritization.test.ts` | Smart Revision | Priority scoring (critical weaknesses, cooling-off penalties, due bonuses). |
| `revision-scheduling.test.ts` | Spaced Repetition | SuperMemo/Leitner intervals (1d, 3d, 7d, 14d, 30d). |
| `technical-seo.test.ts` | Structured Data | Schema.org JSON-LD generation (WebSite, FAQPage, BreadcrumbList). |
| `visual-explanation.test.ts` | KaTeX & Math | Step parsing, Plain-TeX `\buildrel` conversion, delimiter repair. |
| `weak-concept.test.ts` | Taxonomy Diagnostics | Error tags (`CARELESS_RUSH`, `TIME_TRAP`, `CONCEPT_GAP`). |

## 2. Ingestion Tests (`scripts/ingest/jee/__tests__/`)
Command: `npm run test:ingest`

| Test File | Subsystem Covered | Critical Invariants |
| :--- | :--- | :--- |
| `validate.test.ts` | JEE PYQ Data Pipeline | Validates 4-option MCQ formatting, LaTeX syntax, and content hash deduplication. |

## 3. Regression Tests (`tests/regression/`)
Command: `npm run test:regression`

| Test File | Subsystem Covered | Critical Invariants |
| :--- | :--- | :--- |
| `auth-isolation.test.ts` | Multi-Tenant Security | Guarantees User A cannot access User B's sessions or revision notes. |
| `cross-feature-integration.test.ts` | Session & Gamification | Practice session completion correctly triggers XP transactions and streaks. |
| `form-validation-and-concurrent-tabs.test.ts` | Race Conditions | Handles concurrent quiz answers and duplicate submission prevention. |
| `notes-db.test.ts` | Revision Notes Storage | Note creation, updates, and concept cross-referencing. |
| `practice-security.test.ts` | Quiz Engine Security | Verifies answer verification occurs strictly on server; correct options hidden. |
| `prisma-network-failure.test.ts` | Connection Resilience | Verifies `withDatabaseRetry` handles socket drops without crashing. |
| `revision-queue.test.ts` | Queue Mechanics | Verifies queue ordering and status transitions (`NOT_REVIEWED` -> `REVIEWED`). |
| `smart-notes-math-regression.test.ts` | Math in User Notes | Ensures student notes containing math notation render without parse errors. |
| `weak-concept-db.test.ts` | Diagnostics Persistence | Verifies error classification persistence in PostgreSQL. |
