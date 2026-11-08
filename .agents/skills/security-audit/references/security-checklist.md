# Crackrr Security Audit Checklist

## 1. Authentication & Route Guards
- [ ] `proxy.ts` protects all non-public routes with `await auth.protect()`.
- [ ] Public route matcher includes only public marketing, legal, auth, and sitemap paths.
- [ ] Server actions enforce `requireAuthenticatedUser()`.
- [ ] Onboarding gate verified (`onboardingCompleted: true`).

## 2. Multi-Tenant User Isolation
- [ ] No Prisma query reads user data using an untrusted client-supplied `userId`.
- [ ] `QuizSession` mutations verify ownership (`where: { id: sessionId, userId: authCtx.profile.id }`).
- [ ] `RevisionNote` mutations verify ownership (`where: { userId_questionId: ... }`).
- [ ] `RevisionRecord` updates scope strictly to `authCtx.profile.id`.
- [ ] XP transactions cannot be minted or altered by arbitrary client calls.

## 3. Data Validation & Defense
- [ ] Server Action parameters typed, validated, and bounded.
- [ ] Read-only API routes reject mutation verbs (`POST`, `PUT`, `DELETE`) with 405.
- [ ] LaTeX and user notes sanitized against script injection (XSS).
- [ ] Correct question answers are evaluated on server and never leaked to client in practice payloads.

## 4. Secrets & Environment
- [ ] `.env` is uncommitted and excluded in `.gitignore`.
- [ ] Placeholder DB URLs used in CI (`postgresql://ci:ci@...`).
- [ ] No API keys, JWT secrets, or DB passwords logged to console or returned in error payloads.
