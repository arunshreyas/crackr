---
trigger: always_on
---

# Git & Deployment Safety Rules

These rules govern version control workflows, branch protection, CI pipelines, and production deployment safety in Crackrr.

## 1. Branching & Merging Policy
- **Protected Branch**: `main` represents production. Never commit or push directly to `main`.
- **Branch Naming**:
  - `feat/feature-name` for new features
  - `fix/bug-description` for bug fixes
  - `perf/optimization-target` for performance tuning
- **Pull Requests**: All changes must merge into `main` via a Pull Request with passing CI checks.

## 2. Pre-PR Quality Verification
Before submitting a pull request or requesting review, execute the full local verification sequence:
```bash
npm run lint          # Verify ESLint rules pass
npm run typecheck     # Verify zero TypeScript type errors
npm test              # Run unit and ingestion tests
npm run build         # Verify Next.js production build succeeds with Webpack
```

## 3. Strict Safety Invariants
- **Never Automatically Push or Deploy**: Agents must NEVER automatically run `git push origin main` or execute deployment commands without explicit developer confirmation.
- **Never Run Destructive Database Commands**: Commands such as `prisma migrate reset`, `prisma db push --force-reset`, `DROP TABLE`, or `TRUNCATE` are strictly forbidden on staging/production environments.
- **Never Expose Secrets**: Never log, print, or commit `.env` files, production database URLs, or Clerk secret keys.
- **Never Bypass Tests**: Never add `--no-verify`, skip CI checks, or delete failing tests to unblock a build. Fix the underlying issue.

## 4. Production Deployment Constraints
- **Hosting Platform**: Vercel. Production branch is `main`.
- **Build Configuration**: Must execute `next build --webpack` with Node 22 runtime.
- **Environment Variables**: Production environment variables are managed directly in the Vercel dashboard. CI builds use placeholder non-secret credentials.
