# Crackrr UI & Component Patterns Reference

## 1. Dark Theme Color Palette
Crackrr uses a dark aesthetic optimized for long study sessions:
- **Base Background**: `bg-zinc-950` / `bg-slate-900`
- **Surface / Card Background**: `bg-zinc-900/60` / `bg-slate-800/50` border `border-zinc-800`
- **Primary Text**: `text-zinc-100` / `text-white`
- **Muted Text**: `text-zinc-400` / `text-slate-400`
- **Accent Emerald (Success / Actions)**: `text-emerald-400`, `bg-emerald-500/10`, `border-emerald-500/30`
- **Accent Amber (Warnings / Streaks)**: `text-amber-400`, `bg-amber-500/10`, `border-amber-500/30`
- **Accent Rose (Errors / Weaknesses)**: `text-rose-400`, `bg-rose-500/10`, `border-rose-500/30`
- **Accent Indigo (Physics / Info)**: `text-indigo-400`, `bg-indigo-500/10`

## 2. Button Hierarchy & Patterns
- **Primary Action**:
  ```tsx
  <button className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 disabled:pointer-events-none transition-colors">
    Submit Answer
  </button>
  ```
- **Secondary / Ghost**:
  ```tsx
  <button className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-zinc-300 bg-zinc-800/80 hover:bg-zinc-700 rounded-lg border border-zinc-700 transition-colors">
    Save Note
  </button>
  ```

## 3. Hydration Safe Layout (Unnested Buttons)
Never nest buttons inside clickable cards:
```tsx
{/* UNSAFE: Causes React 19 hydration mismatch */}
<button onClick={expandCard}>
  <span>Question Title</span>
  <button onClick={saveNote}>Save</button>
</button>

{/* SAFE: Sibling container layout */}
<div className="flex items-center justify-between p-4 bg-zinc-900 rounded-lg border border-zinc-800">
  <button onClick={expandCard} className="flex-1 text-left font-medium text-zinc-100">
    Question Title
  </button>
  <button onClick={saveNote} aria-label="Save note" className="p-2 text-zinc-400 hover:text-zinc-100">
    <Bookmark className="w-4 h-4" />
  </button>
</div>
```
