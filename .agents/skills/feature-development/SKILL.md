---
name: feature-development
description: >-
  End-to-end workflow for designing, implementing, and verifying new features in Crackrr
  across Next.js 16 App Router, React 19, Server Actions, and Prisma 7. Use when starting
  or developing a new user-facing or backend feature.
---

# Feature Development Workflow

This skill guides the end-to-end development of new features in Crackrr, ensuring architectural integrity, test coverage, and deployment safety.

## Activation Triggers
Activate this skill whenever:
- The user requests a new feature, route, component, or backend service.
- The user asks to "start a feature" or plan feature work.
- Coordinating implementation across Frontend, Backend, and QA specialists.

---

## Step-by-Step Procedure

### Step 1: Architectural Planning & Task Breakdown
1. Inspect existing models in [schema.prisma](../../../prisma/schema.prisma) and relevant services in [lib/server/](../../../lib/server/).
2. Delegate architectural review to the **Lead Architect** agent to break requirements into discrete tasks.
3. Confirm data ownership and authentication requirements (`UserProfile`, Clerk auth context).
4. Review the [Feature Readiness Checklist](./references/checklist.md).

### Step 2: Branch Creation
Create a short-lived feature branch off latest `main`:
```bash
git switch main
git pull --ff-only
git switch -c feat/<short-descriptive-name>
```

### Step 3: Backend Implementation (If Required)
1. If data models change, follow the `database-migrations` skill.
2. Implement business logic in `lib/server/<domain>/` with `import 'server-only'` at the top.
3. Wrap transient database queries with `withDatabaseRetry(...)` from `@/lib/server/db/resilience`.
4. Implement Server Actions in `app/actions/<feature>.ts`:
   - Authenticate with `requireAuthenticatedUser()`.
   - Validate input parameters.
   - Return `{ success: boolean, data?: T, error?: string }`.
   - Revalidate modified route paths with `revalidatePath(...)`.

### Step 4: Frontend Implementation
1. Build reusable UI components in `components/<feature>/` or `components/ui/`.
2. Default to React Server Components (RSC) for page data fetching.
3. Use `'use client'` only for interactive child components with state or event handlers.
4. Adhere to Tailwind CSS v4 styling rules and ensure no nested `<button>` or `<a>` elements exist.
5. If displaying math or physics formulas, pass them through the KaTeX rendering pipeline in `components/notes/` or `lib/server/questions`.

### Step 5: Test Authoring & Quality Gate
1. Add pure unit tests in `tests/unit/<feature>.test.ts` using Node's test runner (`tsx --test`).
2. If modifying auth or cross-feature data, add regression tests in `tests/regression/`.
3. Execute the full verification suite:
   ```bash
   npm run lint
   npm run typecheck
   npm run test:unit
   npm run build
   ```

### Step 6: PR Preparation
1. Review the git diff to ensure no unnecessary changes or secret leaks.
2. Push the branch and open a PR targeting `main`.
3. Never merge directly into `main` without passing CI.

---

## Quality Gates
- `npm run lint`: Zero ESLint warnings or errors.
- `npm run typecheck`: Zero TypeScript diagnostics.
- `npm test`: All unit and ingestion tests pass.
- `npm run build`: Production Webpack build succeeds.
- Multi-tenant data isolation verified: All queries scope by `userId`.

---

## Failure Handling
- **Typecheck failure**: Run `npm run typecheck` and inspect compiler output. Check for missing async params in Next.js 16 page props.
- **Hydration error**: Search JSX for nested interactive elements (`<button>` inside `<button>`).
- **Database timeout**: Verify queries use `withDatabaseRetry` and do not hold long-running pool connections.
