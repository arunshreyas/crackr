---
trigger: glob
globs: "**/*.ts, **/*.tsx, **/*.js, **/*.jsx"
---

# TypeScript & React 19 Conventions

These rules enforce React 19 and Next.js 16 conventions across all TypeScript source files in Crackrr.

## 1. React 19 & Next.js 16 Component Patterns
- **Server Components by Default**: All components are React Server Components (RSC) unless interactivity, DOM event listeners, or client hooks (`useState`, `useEffect`, `useCallback`, `useTransition`) are required.
- **Client Components**: When needed, place `'use client'` at the very top of the file before any imports. Keep client boundaries as deep and small in the tree as possible.
- **Async Components**: In Next.js 16 App Router, async server components can directly fetch data via `lib/server/` services. Avoid client-side `useEffect` data fetching where server rendering is viable.
- **Hydration Safety (Strict)**: React 19 treats hydration mismatches as critical errors.
  - Never nest interactive elements (e.g. `<button>` inside `<button>` or `<a>` inside `<a>`).
  - Never render browser-dependent values (`window`, `localStorage`, non-deterministic dates) directly in SSR without proper synchronization.

## 2. TypeScript Guidelines
- **Strict Typing**: `strict: true` is enabled in `tsconfig.json`. Do not use `any`. Use `unknown` with type narrowing if the type is indeterminate.
- **Explicit Interfaces**: Declare typed interfaces or types for all component props, server action payloads, and return types.
- **Next.js 16 Route Props**: Page props (`params` and `searchParams`) in Next.js 16 are Promises:
  ```typescript
  type PageProps = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
  };
  ```
  Always `await params` or `await searchParams` before accessing their properties.

## 3. State Management & Forms
- Use React 19 action hooks (`useActionState`, `useTransition`, `useOptimistic`) for interactive forms calling Server Actions.
- Ensure pending states disable submit buttons to prevent double-submission.
- Keep local state minimal and derive values whenever possible.
