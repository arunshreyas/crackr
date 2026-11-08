# Crackrr Performance Optimization Checklist

## 1. Database & Prisma
- [ ] Queries in loops converted to `findMany({ where: { id: { in: ids } } })`.
- [ ] Concurrent reads executed via `Promise.all([ ... ])`.
- [ ] Queries use `select: { ... }` to avoid returning large text/explanation fields when unneeded.
- [ ] Queries filter by indexed fields (`userId`, `conceptKey`, `subject`, `status`).
- [ ] Bounded pool timeout (5000ms) active in `lib/server/db/index.ts`.

## 2. Server Rendering & Streaming
- [ ] Heavy cards wrapped in React `<Suspense>` boundaries with lightweight skeletons.
- [ ] Layout components do not perform blocking database queries.
- [ ] Cached data uses Next.js `revalidatePath` on mutation instead of un-cached global fetches.

## 3. Client Assets & Bundles
- [ ] OGL WebGL shader loaded dynamically (`next/dynamic` with `ssr: false`).
- [ ] Lucide icons imported individually from `lucide-react`.
- [ ] No server packages (`@prisma/client`, `pg`, `server-only`) imported in client components.
- [ ] KaTeX CSS loaded efficiently without blocking main page paints.

## 4. Build Metrics
- [ ] `npm run build` succeeds cleanly.
- [ ] First Load JS shared by all chunks is under 150 kB.
