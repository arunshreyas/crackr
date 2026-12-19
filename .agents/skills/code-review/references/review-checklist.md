# Crackrr Code Review Checklist

## 1. Correctness & Logic
- [ ] Requirements from user request are fully satisfied.
- [ ] Edge cases handled (null values, empty lists, extreme difficulty or XP values).
- [ ] No regression introduced to existing features.

## 2. Server Boundary & Architecture
- [ ] Any file accessing database or auth has `import 'server-only'` at the top.
- [ ] No database client or server secrets imported in client components.
- [ ] Server actions in `app/actions/` return standardized result objects.
- [ ] Next.js 16 route `params` are awaited.

## 3. Security & Data Isolation
- [ ] Authenticated user context derived strictly from Clerk session.
- [ ] All database queries filter by authenticated user ID (`userId: authCtx.profile.id`).
- [ ] Input parameters validated before execution.
- [ ] No credentials, session tokens, or API keys committed.

## 4. UI & DOM Invariants
- [ ] No nested interactive elements (`<button>` inside `<button>`).
- [ ] KaTeX math expressions normalized and wrapped in error fallback.
- [ ] Tailwind CSS v4 classes used semantically.
- [ ] WCAG AA color contrast maintained.

## 5. Verification Commands
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run typecheck` passes with 0 errors.
- [ ] `npm test` passes (unit + ingest).
- [ ] `npm run build` succeeds (`next build --webpack`).
