# Feature Readiness Checklist

Use this checklist before finalizing any feature branch in Crackrr.

## 1. Architecture & Boundaries
- [ ] Server files import `'server-only'` at line 1.
- [ ] No Prisma or database imports inside Client Components (`'use client'`).
- [ ] Mutations implemented as Server Actions in `app/actions/`.
- [ ] Page route parameters correctly awaited (`await params`, `await searchParams`).

## 2. Authentication & Authorization
- [ ] Protected routes guarded by `proxy.ts` middleware.
- [ ] Server Actions call `requireAuthenticatedUser()` or `getAuthenticatedUser()`.
- [ ] Database queries explicitly filter by `userId: authCtx.profile.id`.
- [ ] Client cannot inject arbitrary user IDs.

## 3. UI & Accessibility
- [ ] Built with Tailwind CSS v4 design tokens.
- [ ] No nested `<button>` or `<a>` elements (React 19 hydration safe).
- [ ] High-contrast dark mode legibility (WCAG AA).
- [ ] KaTeX math formulas normalized and protected with error fallbacks.
- [ ] Responsive across mobile (320px) to desktop viewports.

## 4. Verification Suite
- [ ] `npm run lint` passes (0 errors).
- [ ] `npm run typecheck` passes (0 errors).
- [ ] `npm test` passes (unit + ingest).
- [ ] `npm run build` succeeds (`next build --webpack`).
