---
trigger: glob
globs: "proxy.ts, **/lib/server/auth/**, **/app/actions/**, **/app/api/**, **/app/**"
---

# Authentication & Security Rules

These rules enforce strict multi-tenant isolation, authorization controls, and secrets safety in Crackrr.

## 1. Authentication Layer
- Route-level security is enforced via `clerkMiddleware` in `proxy.ts`.
- Public routes are explicitly defined in `proxy.ts`. All other routes require an active Clerk session (`await auth.protect()`).
- In server-side logic and Server Actions, always resolve identity through:
  - `requireAuthenticatedUser()`: Ensures the user is logged in AND has completed onboarding (`onboardingCompleted: true`).
  - `getAuthenticatedUser()`: Resolves identity or returns `null` if unauthenticated.

## 2. Multi-Tenant User Isolation
- **Strict Data Scoping**: All Prisma queries that access user-owned records (`QuizSession`, `QuizAnswer`, `RevisionNote`, `RevisionRecord`, `XPTransaction`) MUST explicitly filter by `userId: authCtx.profile.id`.
- Never trust client-supplied `userId` parameters. The user ID must come directly from the verified `authCtx.profile.id`.
- Mutations on revision notes or quiz sessions must verify ownership before modifying or deleting records.

## 3. Input Validation & Defense in Depth
- Always validate input arguments to Server Actions and API Route Handlers.
- Ensure usernames conform to alphanumeric/slug rules and difficulty/status values match expected enums.
- Sanitize HTML and escape user-supplied strings before rendering or storing to prevent Cross-Site Scripting (XSS).
- API routes (`app/api/**`) must reject unsupported HTTP methods with `405 Method Not Allowed`.

## 4. Secrets & Credentials Policy
- Never commit `.env` or hardcode credentials into the repository.
- Never log session tokens, JWTs, database connection strings, or Clerk secret keys.
- CI and build scripts must only use placeholder database URLs (`postgresql://ci:ci@127.0.0.1:5432/crackrr_ci`).
- Any operation altering sensitive auth configuration requires explicit human approval.
