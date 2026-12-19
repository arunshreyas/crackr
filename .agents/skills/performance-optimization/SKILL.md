---
name: performance-optimization
description: >-
  Performance auditing and optimization runbook for Crackrr covering database connection
  pooling, query batching, React Server Component streaming, bundle size, and sub-second
  route rendering. Use when optimizing page speed or server efficiency.
---

# Performance Optimization Workflow

This skill guides performance profiling, database query optimization, client bundle trimming, and render efficiency across Crackrr.

## Activation Triggers
Activate this skill whenever:
- Pages take longer than expected to load or stream.
- Database queries experience high latency or pool exhaustion.
- Client bundle size exceeds budgets.
- Profiling memory usage, WebGL shader impact, or KaTeX rendering times.

---

## Step-by-Step Procedure

### Step 1: Database Query & Pooling Optimization
1. Audit database queries in `lib/services/dashboard.ts` and `lib/server/`:
   - Replace sequential `await prisma...` calls with `await Promise.all([...])` where queries are independent.
   - Use `select` projections to fetch only necessary columns instead of returning whole tables:
     ```typescript
     prisma.userProfile.findUnique({
       where: { id: userId },
       select: { xp: true, level: true, currentStreak: true }
     });
     ```
   - Ensure query filter columns are indexed in `prisma/schema.prisma` (`@@index([userId])`, `@@index([conceptKey])`).
2. Verify `pg.Pool` settings in `lib/server/db/index.ts`:
   - Keep `max: 10` for serverless environments.
   - Maintain `connectionTimeoutMillis: 5000` to prevent stalled connections from hanging server processes.

### Step 2: React Server Components & Streaming
1. Move non-critical data fetching below the fold using React Suspense:
   ```tsx
   <Suspense fallback={<DashboardMetricsSkeleton />}>
     <DashboardMetrics userId={userId} />
   </Suspense>
   ```
2. Keep layouts free of heavy blocking data fetching so the shell renders instantly.

### Step 3: Bundle Size & Client Asset Optimization
1. Dynamic imports for heavy client libraries:
   - Lazy load WebGL components like `PlasmaWave` using `next/dynamic` with `ssr: false`.
   - Ensure `lucide-react` imports use named imports so tree-shaking functions efficiently.
2. Review the [Performance Checklist](./references/perf-checklist.md).

### Step 4: Verification & Benchmarking
1. Run Webpack production build to check generated bundle sizes:
   ```bash
   npm run build
   ```
2. Verify all test suites continue to pass without race conditions:
   ```bash
   npm test
   ```

---

## Quality Gates
- No unindexed database queries in hot paths.
- Bundle sizes stay within reasonable bounds (Next.js route report shows green/yellow sizes).
- Zero N+1 query loops in dashboard or practice routes.
- Webpack production build completes without warnings.

---

## Failure Handling
- **Database pool timeout**: Check for unclosed client connections or unindexed queries causing full table scans.
- **Client bundle spike**: Inspect recent client imports; check if a server-only package was accidentally imported in a `'use client'` component.
