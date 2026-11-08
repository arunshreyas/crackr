---
name: security-audit
description: >-
  Security assessment protocol for Crackrr auditing multi-tenant user data isolation,
  Clerk authentication middleware, Server Action input validation, XSS prevention, and
  credential protection. Use when performing security audits or hardening endpoints.
---

# Security Audit Workflow

This skill outlines the protocol for performing comprehensive security audits across Crackrr, verifying authentication controls, multi-tenant isolation, input validation, and credential protection.

## Activation Triggers
Activate this skill whenever:
- Auditing authentication and authorization mechanisms.
- Verifying multi-tenant user data isolation.
- Adding or reviewing Server Actions or API routes.
- Checking for secrets leakage or input vulnerabilities.

---

## Step-by-Step Procedure

### Step 1: Middleware & Route Protection Audit
1. Inspect `proxy.ts`:
   - Check the `isPublicRoute` matcher. Ensure private paths (`/dashboard`, `/practice`, `/revision`, `/notes`, `/settings`, `/profile`) are NOT included in public routes.
   - Verify `await auth.protect()` executes for all non-public routes.
2. Review API route handlers (`app/api/**`):
   - Ensure unsupported methods (e.g. POST to `/api/coverage` or `/api/progress`) return `405 Method Not Allowed`.

### Step 2: Multi-Tenant Data Isolation Audit
1. Audit all Server Actions in `app/actions/*.ts` and services in `lib/server/`:
   - Verify identity is resolved via `requireAuthenticatedUser()` or `getAuthenticatedUser()`.
   - Verify the database query filters strictly by `userId: authCtx.profile.id` or `authCtx.clerkId`.
   - Confirm that client-supplied `userId` or foreign IDs cannot be used to read or modify another user's `RevisionNote`, `QuizSession`, or `RevisionRecord`.
2. Consult the [Security Audit Checklist](./references/security-checklist.md).

### Step 3: Input Validation & XSS Prevention
1. Validate arguments to all Server Actions:
   - Strings must be length-bounded and trimmed.
   - Enums (`Stream`, `QuestionSubject`, `OptionLabel`, `RevisionStatus`) must be validated against schema types.
2. Verify HTML and LaTeX sanitization:
   - Ensure user notes and formula inputs do not allow raw `<script>` tags, `onload` handlers, or unescaped HTML injection.

### Step 4: Secrets & Credentials Protection
1. Search codebase for accidentally committed credentials or tokens:
   - Check git status and staged files.
   - Verify `.env` is listed in `.gitignore`.
   - Confirm that CI configuration (`.github/workflows/ci.yml`) only uses placeholder URLs and prints no secrets.

### Step 5: Execute Automated Security Tests
Run the dedicated security and auth regression test suites:
```bash
# Auth gateway unit tests
npx tsx --test tests/unit/auth-security.test.ts

# Payload validation and route protection tests
npx tsx --test tests/unit/payload-validation.test.ts

# Multi-tenant isolation regression tests
npx tsx --test tests/regression/auth-isolation.test.ts

# Practice session answer-leak security tests
npx tsx --test tests/regression/practice-security.test.ts
```

---

## Quality Gates
- All security test suites pass (100% pass rate).
- Zero IDOR vulnerabilities in database access layer.
- Zero secrets committed to git or exposed in client bundles.
- Route middleware protects all authenticated routes.

---

## Failure Handling
- **Isolation leak found**: Immediately scope the query by `userId: authCtx.profile.id` and add a regression test in `tests/regression/auth-isolation.test.ts`.
- **Secret exposed**: Immediately revoke the credential in Clerk/PostgreSQL and update the local environment.
