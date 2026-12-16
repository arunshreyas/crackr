# Launch readiness • 16 December 2026
Hold release. Base e16024c, fix/application-stability. Staged marketing and local agent assets excluded. No confirmed production crash signature in local development log or Vercel crackr error logs (24 hours). No existing browser suite. Node 24.19, isolated local PostgreSQL, placeholder Clerk build. Baseline typecheck, ingest and webpack pass. Chromium widths 390/1440 returned 307 on dashboard. Placeholder Clerk does not establish an authenticated session.

|ID / severity / area|Reproduce and cause|Resolution / status|Regression evidence / commit|
|---|---|---|---|
|S1 high build|Generate from tracked schema then compile local battle sources. Generated client contained missing schema. Unit import hits server-only. ESLint scans bundled vendor JS and external skills.|Restore matching schema and migration, load test helper, scope vendor ignores. Open.|109/110 units, 141 lint errors. Clean generation pending|
|S2 high practice|Reject action transport while checking. Busy flags reset only after await. Blank options pass selection.|Handle rejection, validate MCQs and isolate rendering. Open.|Transport test pending|
|S3 high rewards|Complete same perfect session concurrently. Bonus precedes unconditional session update. Abandon can overwrite completion.|Serialize completion and answer writes, atomic bonus. Open.|Concurrent integration pending|
|S4 high identity|Missing Clerk ID uses first address even if unverified. Raw exception text can reach actions.|Verified primary only and safe fallback. Open.|Auth and network regressions pending|
|S5 medium landing|Read FAQ and XP illustration. Unsupported Advanced and speed claims.|Align with actual XP rules. Open.|Inspect text|
|S6 medium test data|Run regression against clean migrations. Fixtures expect existing questions.|Seed isolated MCQs. In progress.|Empty database setup failures, seeded rerun pending|
|P1 critical lifecycle|Concurrent join/finalize reads stale state, unconditional rewards and separate XP. Lobby exposes questions. Partial question banks accepted.|Transactional guards, immutable paper and masked state. Open.|Two-player regression pending|
|P2 high multiplayer|No routes, UI, matching, invitation handling, flag or transport. Supabase only in spec.|Implement behind server flag. Open.|Browser and load tests pending|
