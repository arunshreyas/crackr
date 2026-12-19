---
trigger: glob
globs: "**/components/**, **/app/**/page.tsx, **/app/**/layout.tsx, **/app/**/loading.tsx"
---

# UI & Accessibility Rules

These rules govern the visual design, Tailwind CSS v4 styling, KaTeX math typesetting, and accessibility standards for Crackrr.

## 1. Design System & Tailwind CSS v4
- **Tailwind CSS v4**: Use utility classes defined in the modern Tailwind v4 engine. Avoid legacy arbitrary utility patterns when semantic classes exist.
- **Theme & Contrast**: Crackrr uses a sleek dark-mode aesthetic (slate/zinc/gray foundations with emerald/indigo/amber accents). Maintain high contrast ratios (WCAG AA minimum: 4.5:1 for normal text, 3:1 for large text).
- **Icons**: Use `lucide-react` icons. Standardize sizing via utility classes (`w-4 h-4`, `w-5 h-5`). Add `aria-hidden="true"` to decorative icons.

## 2. KaTeX & Mathematical Typography
- JEE questions involve complex mathematical formulas, chemical equations, and Plain-TeX reaction arrows.
- Before passing math strings to KaTeX or rendering components:
  - Convert Plain-TeX arrows (e.g. `\buildrel`) to LaTeX `\xrightarrow{}`.
  - Normalize TeX comparison operators (`\ne`, `\ge`, `\le`).
  - Handle Unicode subscripts/superscripts and HTML `<sub>`/`<sup>` elements gracefully.
  - Repair unclosed or mismatched math delimiters (`$$` vs `$`).
- Always wrap math rendering components in an error boundary or fallback renderer so a single malformed LaTeX expression never crashes the entire question or page.

## 3. Accessibility & DOM Invariants
- **Interactive Elements**: Every interactive element (`<button>`, `<a>`, `<input>`) must have an accessible name via text content, `aria-label`, or `aria-labelledby`.
- **Keyboard Navigation**: Ensure all interactive controls are focusable with visible focus indicators (`focus-visible:ring-2`).
- **No Invalid Nesting**: Never nest interactive elements (e.g., `<button>` inside `<button>` or `<a>` inside `<button>`). This causes hydration mismatches in React 19 and violates HTML accessibility specifications.
- **Responsive Layout**: Design mobile-first. Ensure quiz sessions and revision cards render legibly on viewports from 320px upwards without horizontal overflow.
