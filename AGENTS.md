<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Crackrr — Central Engineering & Agent Instructions

## 1. Project Overview

**Crackrr** is an AI-assisted, high-performance JEE (Joint Entrance Examination) preparation platform designed for competitive engineering exam aspirants in India covering Physics, Chemistry, and Mathematics.

Key capabilities include:
- **MCQ Practice Engine**: Curated authentic JEE Mains past-year questions (PYQs) with four-option single-correct format, LaTeX math typography via KaTeX, and multi-step worked solutions.
- **Smart Revision & Spaced Repetition**: Algorithmically scheduled concept reviews based on user performance, confidence ratings, and review intervals (`NOT_REVIEWED`, `REVIEWED`, `NEEDS_PRACTICE`), paired with personal revision notes.
- **Weak Concept Diagnostics**: Automated tagging and taxonomy (`SUBJECT::Chapter::Topic`) tracking error archetypes such as `CARELESS_RUSH`, `TIME_TRAP`, `CONCEPT_GAP`, and `DIFFICULTY_CEILING`.
- **Gamification & Mastery**: Level-scaled XP rewards, penalty deductions at advanced mastery tiers, streak tracking, daily login rewards, and tiered competitive ranks.
- **SEO & Performance Architecture**: Structured JSON-LD schema (Schema.org WebSite, SoftwareApplication, BreadcrumbList, FAQPage), dynamic OpenGraph cards, and sub-second route delivery.

---

## 2. Technology Stack

- **Framework**: Next.js 16.3.6 (App Router)
- **UI Runtime**: React 19.2.8 & React DOM 19.2.8
- **Styling**: Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/postcss`)
- **Typography & Icons**: KaTeX 0.18.9 (math rendering), Lucide React 1.49.0
- **Visuals**: OGL 1.0.11 (WebGL landing shader)
- **Database & ORM**: PostgreSQL with Prisma ORM 7.10.0 (`@prisma/client`, `@prisma/adapter-pg`, `pg` 8.23.0)
- **Authentication**: Clerk (`@clerk/nextjs` 7.9.7, `@clerk/themes` 2.4.57)
- **TypeScript**: TypeScript 5.x with strict type checking
- **Testing**: Node.js test runner executed via `tsx` (`tsx --test`)
- **Build / Bundler**: Webpack via `next build --webpack` (Node 22 target)

---

## 3. Repository Architecture & Directory Structure

```text
crackrr/
├── .agents/                 # AI engineering configuration (rules, skills, agents)
│   ├── agents/              # Specialist agent personas (Lead Architect, Frontend, Backend, QA, Security)
│   ├── rules/               # Modular persistent constraints (architecture, db, auth, react, testing, git)
│   └── skills/              # Reusable agent runbooks & workflows
├── app/                     # Next.js 16 App Router
│   ├── actions/             # Server Actions (notes, onboarding, practice, revision, settings)
│   ├── api/                 # Read-only Route Handlers (/api/coverage, /api/progress)
│   ├── dashboard/           # User dashboard and mastery hub
│   ├── practice/            # Interactive quiz and practice session UI
│   ├── revision/            # Spaced repetition revision queue
│   ├── notes/               # Smart revision notes repository
│   ├── leaderboard/         # Global & tier leaderboards
│   ├── ranks/               # Rank system & badges
│   ├── onboarding/          # Student profile setup flow
│   ├── settings/            # Account & preferences settings
│   ├── layout.tsx           # Root layout with ClerkProvider and global styles
│   └── page.tsx             # Public landing page with PlasmaWave shader
├── components/              # React components
│   ├── dashboard/           # Metric cards, subject bars, streak displays
│   ├── landing/             # Marketing hero, feature showcases
│   ├── notes/               # Note cards, editor, math previews
│   ├── revision/            # Spaced repetition review queues
│   ├── seo/                 # Structured data (JSON-LD) injections
│   ├── ui/                  # Primitives (buttons, badges, dialogs, inputs)
│   └── PlasmaWave/          # WebGL landing hero visualization
├── docs/                    # Architecture records, CI workflows, QA audit test cases
├── lib/                     # Core business logic and shared utilities
│   ├── prisma.ts            # Re-exporting singleton prisma client with 'server-only'
│   ├── seo/                 # Schema generators, metadata utilities
│   ├── server/              # Server-only domain services
│   │   ├── auth/            # Clerk session resolution & profile synchronization
│   │   ├── concepts/        # Taxonomy and concept-key parsing
│   │   ├── db/              # Prisma client initialization & retry resilience
│   │   ├── gamification/    # XP, streak, and tier calculation algorithms
│   │   ├── notes/           # Revision notes domain logic
│   │   ├── practice/        # Session scoring and option normalization
│   │   ├── profile/         # User profile lookup & mutations
│   │   ├── progress/        # Aggregated coverage statistics
│   │   ├── questions/       # LaTeX parsing, step extraction, KaTeX formatting
│   │   └── revision/        # Spaced repetition queue sorting & scheduling
│   └── services/            # Dashboard and data aggregation services
├── prisma/                  # Prisma ORM 7 schema and SQL migrations
│   ├── migrations/          # Version-controlled SQL migration steps
│   └── schema.prisma        # Canonical database schema
├── public/                  # Static assets, fonts, icons, manifest
├── scripts/                 # Ingestion pipelines and offline testing scripts
│   └── ingest/jee/          # JEE past paper ingestion and data validation
├── tests/                   # Automated test suites (Node.js test runner)
│   ├── regression/          # Database, auth isolation, and concurrency tests
│   ├── unit/                # Pure logic unit tests (gamification, SEO, KaTeX, revision)
│   └── test-helper.ts       # Shared test fixtures and mocking helpers
├── prisma7.config.ts        # Prisma 7 CLI configuration with connection resolution
├── proxy.ts                 # Clerk middleware route protection
└── package.json             # Scripts, dependencies, and project metadata
```

---

## 4. Database Architecture & Resilience

The PostgreSQL database is managed through Prisma 7 using the PrismaPg driver adapter (`@prisma/adapter-pg` over `pg.Pool`).

### Data Models
- **`UserProfile`**: Core user entity linked to Clerk (`clerkId`), tracking education stream (`PCM`, `PCMC`, `PCB`, `PCMB`), daily goals, XP, level, streaks, and onboarding status.
- **`Question`**: JEE questions with `subject`, `chapter`, `topic`, `year`, `difficulty`, `correctOption` (A/B/C/D), `contentHash`, and LaTeX `explanation`.
- **`QuestionOption`**: Normalized choices for each question (4 options per MCQ).
- **`QuizSession` & `QuizAnswer`**: Practice run sessions and individual user answers.
- **`XPTransaction`**: Audited XP history with reason codes.
- **`Achievement` & `UserAchievement`**: Milestone badges.
- **`RevisionNote`**: Personal student annotations and concept takeaways.
- **`RevisionRecord`**: Spaced repetition tracking per user and canonical `conceptKey`.

### Database Resilience Requirements
- **Server Boundary**: All database imports must use `import 'server-only'` or resolve through `@/lib/server/db`. Never import Prisma in client components.
- **Connection Pooling**: Bounded connection timeouts (5 seconds), idle client cleanup (30 seconds), and explicit idle error logging (`pool.on('error')`).
- **Retry Mechanism**: Queries sensitive to transient socket drops must be wrapped in `withDatabaseRetry(...)` from `@/lib/server/db/resilience`.
- **Migration Safety**: Always use versioned SQL migrations (`prisma/migrations`). Never execute destructive commands (`prisma migrate reset`, `db push --force-reset`) on production or shared databases.

---

## 5. Authentication & Authorization

Authentication is powered by Clerk (`@clerk/nextjs`):
- **Middleware**: `proxy.ts` applies `clerkMiddleware()` and protects all non-public routes.
  - Public routes: `/`, `/privacy(.*)`, `/terms(.*)`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image(.*)`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/webhook(.*)`.
- **Identity Resolution**: `getAuthenticatedUser()` in `lib/server/auth/index.ts` performs local JWT verification (0ms network delay) and resolves the database `UserProfile`.
- **Automatic Email Re-linking**: Handles returning users whose Clerk ID changed by matching verified primary email.
- **Onboarding Gate**: `requireAuthenticatedUser()` guarantees the user is authenticated and has finished onboarding (`onboardingCompleted: true`).
- **Multi-Tenant Data Isolation**: Every database read, mutation, and Server Action MUST filter or set `userId: authCtx.profile.id`. Users must never view or mutate another user's session, notes, or revision records.

---

## 6. Coding & Component Conventions

- **Next.js 16 & React 19**: Components are Server Components by default. Use `'use client'` strictly when interactive hooks (`useState`, `useEffect`, `useActionState`) or browser APIs are required.
- **Server Actions**: All mutations belong in `app/actions/*.ts`. Always validate inputs before invoking database services. Return structured objects `{ success: boolean, error?: string, data?: T }`.
- **DOM Nesting & Hydration Safety**: React 19 enforces strict hydration checks. Never nest interactive elements (e.g. `<button>` inside `<button>` or `<a>` inside `<a>`).
- **KaTeX & Math Formatting**: All mathematical notation, reaction arrows, subscripts, and symbols must be normalized before rendering to prevent client-side KaTeX parse crashes. Use the utilities in `lib/server/questions`.
- **Strict TypeScript**: Never use `any`. Always declare specific types for function arguments, database payloads, and server responses.

---

## 7. Testing Infrastructure

Crackrr uses the native Node.js test runner executed through `tsx --test`.

### Available Test Commands
```bash
# Run pure logic unit tests
npm run test:unit

# Run JEE question ingestion validation
npm run test:ingest

# Run integration and regression tests (auth, isolation, DB network resilience)
npm run test:regression

# Run the standard pre-commit test suite (unit + ingest)
npm test

# Run the complete test suite (unit + ingest + regression)
npm run test:all

# Static verification
npm run typecheck
npm run lint
```

Quality Gate: All existing tests must pass before opening a pull request or preparing a release.

---

## 8. Git & Deployment Safety

- **Branching Model**: `main` is production. Work in short-lived branches:
  - `feat/description` for new features
  - `fix/description` for bug fixes
- **Pull Requests**: Pull requests must target `main`. Never push directly to `main`.
- **Pre-Merge Quality Gate**:
  1. `npm run lint` passes without errors or warnings.
  2. `npm run typecheck` passes without TypeScript errors.
  3. `npm test` (or `npm run test:all`) passes completely.
  4. `npm run build` succeeds using `next build --webpack`.
- **Irreversible Operations Gate**: Never run destructive database commands or force pushes without explicit developer approval.
- **Secrets Protocol**: Never commit `.env` or paste live database connection strings or Clerk API keys into chat or code comments. Build steps must rely on placeholder environment variables.

---

## 9. Antigravity CLI Customizations

The repository provides modular AI customizations inside `.agents/`:
- **Specialist Rules** (`.agents/rules/`): Modular, persistent operational constraints loaded automatically based on trigger conditions.
- **Specialist Agents** (`.agents/agents/`): Five dedicated personas (Lead Architect, Frontend Engineer, Backend Engineer, QA Engineer, Security Reviewer).
- **Reusable Skills** (`.agents/skills/`): Ten comprehensive skills covering feature development, debugging, migrations, testing, code review, UI, SEO, performance, security, and releases.
