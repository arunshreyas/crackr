---
trigger: always_on
---

# Architecture & Project Conventions

These rules govern overall repository structure and code placement in Crackrr.

## 1. Directory & Layering Invariants
- **App Router (`app/`)**: Follow Next.js 16 conventions. Pages (`page.tsx`), layouts (`layout.tsx`), route handlers (`api/**/route.ts`), and Server Actions (`actions/*.ts`).
- **Components (`components/`)**: Reusable UI and feature components. Subdirectories: `ui/` for primitives, `dashboard/`, `landing/`, `notes/`, `revision/`, `seo/`, `PlasmaWave/`.
- **Domain Services (`lib/server/`)**: Pure business logic and database interactions. Must include `import 'server-only'` at the top of every file.
- **Data Access (`lib/server/db/`)**: Database connection initialization and resilience helpers. All Prisma access routes through `@/lib/server/db` or `@/lib/prisma`.
- **Testing (`tests/`)**: Automated test suites executed via `tsx --test`. Never mix testing logic into production code bundles.

## 2. Server Boundary Enforcement
- Any module touching PostgreSQL, Prisma, Clerk server APIs, or environment secrets MUST have `import 'server-only'` at the top.
- Client components (`'use client'`) must never import from `lib/server/` or `@prisma/client`.
- Data transfers between client and server must occur via Server Components props or Server Actions (`app/actions/*`).

## 3. Server Actions & Mutations
- Mutations must be implemented as Server Actions in `app/actions/*.ts`.
- Every action must authenticate the user via `requireAuthenticatedUser()` or `getAuthenticatedUser()`.
- Return standardized result structures:
  ```typescript
  type ActionResult<T> = {
    success: boolean;
    data?: T;
    error?: string;
  };
  ```
- Revalidate paths explicitly (`revalidatePath(...)`) after modifying persisted entities.

## 4. Architectural Prohibitions
- Never create ad-hoc global database clients; use the singleton in `lib/server/db/index.ts`.
- Never put database queries directly inside React Client Components.
- Never bypass the `lib/server/auth` layer for user authentication.
- Never write business logic inside Next.js layout components.
