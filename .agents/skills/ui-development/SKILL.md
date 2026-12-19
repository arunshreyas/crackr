---
name: ui-development
description: >-
  Guidelines and workflows for developing responsive, accessible, dark-themed UI
  components in Crackrr using Tailwind CSS v4, React 19, Lucide icons, and KaTeX math
  typesetting. Use when creating or refining UI components.
---

# UI Development Workflow

This skill guides the construction and refinement of interactive, accessible, and high-performance user interface components in Crackrr.

## Activation Triggers
Activate this skill whenever:
- Creating or editing React components in `components/` or pages in `app/`.
- Styling layouts with Tailwind CSS v4.
- Implementing KaTeX math rendering, chemistry formulas, or diagram displays.
- Fixing hydration mismatches or improving web accessibility (a11y).

---

## Step-by-Step Procedure

### Step 1: Component Specification & Boundary
1. Determine whether the component needs interactive state:
   - **Static or Data-Display**: Implement as a React Server Component (no `'use client'`).
   - **Interactive**: Mark with `'use client'` at the top. Keep client components as leaf nodes.
2. Review the [UI Patterns Reference](./references/ui-patterns.md).

### Step 2: Styling with Tailwind CSS v4
1. Apply Crackrr's dark theme palette (zinc/slate background, high-contrast text, emerald/indigo accents).
2. Use modern Tailwind v4 utilities. Avoid arbitrary CSS values when semantic tokens are available.
3. Incorporate `lucide-react` icons with standard sizing (`w-4 h-4`, `w-5 h-5`) and `aria-hidden="true"` on decorative icons.

### Step 3: Mathematical Typesetting & KaTeX
1. For JEE question texts, options, explanations, and student revision notes:
   - Use the math normalization helpers from `lib/server/questions`.
   - Support inline math (`$...$`) and display math (`$$...$$`).
   - Normalize Plain-TeX reaction arrows (`\buildrel` -> `\xrightarrow{}`).
2. Wrap math rendering in an error boundary with a fallback display so a single invalid LaTeX expression never breaks the page.

### Step 4: Hydration & Accessibility Auditing
1. **DOM Invariants**: Ensure interactive elements are never nested (e.g., no `<button>` inside `<button>`).
2. **Keyboard Navigation**: Verify interactive elements have visible focus rings (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`).
3. **Screen Readers**: Add `aria-label` to icon-only buttons.
4. **Responsive Check**: Test layout down to 320px viewport width to prevent horizontal overflow.

### Step 5: Verification
Run static checks and DOM nesting regression tests:
```bash
npm run lint
npm run typecheck
npx tsx --test tests/unit/practice-markup.test.ts
npm run build
```

---

## Quality Gates
- React 19 hydration safe (zero invalid DOM nestings).
- TypeScript compiles cleanly.
- Dark theme meets WCAG AA contrast standards.
- KaTeX renders without crashing on malformed inputs.

---

## Failure Handling
- **Hydration failed on client**: Check for conditional rendering using `typeof window !== 'undefined'` or non-deterministic values during SSR.
- **KaTeX parse error**: Verify the math string has balanced delimiters and is processed by `lib/server/questions` normalization.
