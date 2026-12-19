# Crackrr launch readiness · 16 December 2026

**Initial assessment before production authorisation.** The local release candidate passes the functional checks below. Keep `PVP_ENABLED` unset or false until staging verifies the real question bank, email-link signup, hosting limits, rollback and production incident evidence. No deployment, remote migration, merge or push was performed.

## Production follow-up for PR #2

The following status supersedes the earlier pre-release hold for the core application. The owner requested release to main. Keep PvP disabled pending separate verification. Staging was paused to free the Supabase slot. Production resumed with 9,823 questions (3,098 physics, 3,003 chemistry, 3,722 maths), all with four options. Nine migrations were already present, including the original battle schema. There were no existing battles. Applied battle integrity and revision access protection, then verified an empty Prisma diff. The server role retained access and the two Supabase client roles had no direct grants on revision tables or migration history. Confirmed read access, without writing synthetic student activity. Staging will need the revision protection migration when resumed.

Real inbox verification, historical crash attribution, hosted load, signed-out redirect behaviour and rollback testing remain open. No independent backup restore drill was performed. The entries below describe earlier checkpoints.

## Evidence and limits

The initial checkout was `feat/marketing-know-what-to-practise-next` at e16024c with 100 staged showcase files, an edited skills lock, untracked agent skills, educational reels, three unrelated test files and the untracked battle prototype. The launch branches preserve that work. Only the battle prototype was incorporated. The initial tracked tree had global and route error boundaries, Clerk middleware, PostgreSQL through PrismaPg, bounded pooling, retry helpers, persisted practice, revision and notes. The configured database was never used for testing. No production database provider was inferred from example comments.

Read-only staging preflight on 16 December found both Vercel projects `crackr` and `crackr-app` linked to the same repository and production branch `main`, both serving remote main commit `493a237` on Node 24.x. The release checklist targets Node 22.x. Both projects returned no production error logs for the preceding 24 hours. Both scope the same DATABASE_URL, DIRECT_URL and Clerk entries to Preview and Production. No isolated preview overrides were visible. Treat preview as production-connected until isolated credentials are verified. Do not push a preview-triggering branch or run staging writes there. Confirm which project should host staging and isolate both projects from unintended preview traffic. The candidate includes earlier SEO and marketing commits `5852a49` and `e16024c` beyond remote main. Review the full diff before release.

No evidence supports attributing the reported crashes to a single cause. Initial local Webpack development on 127.0.0.1 stalled on signup for 30 seconds. Two localhost development runs subsequently served the page. The exact cause of the first stall remains unknown.

Baseline typecheck, ingestion and Webpack succeeded with the existing generated client. ESLint reported 141 errors and 2,650 warnings across bundled third-party code. One of 110 unit tests failed during import. Empty-database regression hooks required existing questions. After isolated seeding all 54 original regressions passed. No browser suite existed. An unauthenticated Dashboard request returned 307 at each viewport.

## Issue register

Each row records reproduction, cause, change, test evidence and commit. Open items remain release gates.

|ID and severity|Affected flow, reproduction and cause|Resolution and status|Verification and revision|
|---|---|---|---|
|S1 high|Regenerate Prisma from the old schema with the supplied battle code present. Generated client had missing source models. Unit import hit server-only. Lint scanned third-party scripts.|Restored schema and supplied SQL, loaded test helper, scoped vendor ignores. Fixed.|Clean install, generation, typecheck, lint and build. d75db54|
|S2 high|Reject an in-flight practice action. Busy flags were cleared only after successful transport. Blank options reached selection.|Return recoverable errors, preserve form state, guard navigation, filter malformed items, bound math cache and render escaped fallback. Fixed for tested cases.|practice-recovery, two complete desktop and mobile runs. f7b139d, fbc8d5d|
|S3 high|Finish a perfect session concurrently. Bonus preceded unconditional completion. Stale abandon could overwrite status.|Lock session and profile in consistent order, atomically record bonus, restrict abandon to active sessions. Fixed.|Three concurrent completions and duplicate submissions in practice-security. f7b139d|
|S4 high|Unknown Clerk ID used the first address regardless of verification. Unrecognized errors exposed text.|Relink only unique verified primary email with old identity guard. Redact fallback errors. Fixed in source, ambiguous and rotated live identities still need staging.|Auth gateway, isolation and network tests, Clerk onboarding. f7b139d|
|S5 medium|FAQ and landing illustration advertised Advanced coverage and pace bonuses unsupported by scoring.|Replaced with Main and actual +20 and +40 rules. Fixed.|Source inspection and production build. f7b139d|
|S6 medium|Run database suite on empty schema. Fixtures require a populated bank.|Added guarded seed for blank local test databases. Fixed.|60 synthetic four-option questions and successful fresh regression runs. 7564faf|
|S7 high|390px viewport placed sticky header beside content, leaving 177px for practice.|Stack header, narrow tabs and wrap note filters. Fixed.|Dashboard, practice, revision, notes, progress, profile widths fell from 512/413/390/648/554/556 to 390 each. ad30f9c|
|S8 high|Save a note for an unanswered active question and receive its worked solution. Failed edits and deletes could mislead users.|Guard first-time pending saves, mask live battle identifiers, retain edit state and confirm persistence. Isolate visual failures. Fixed for tested paths.|Network regression checks denial and separately injects write failure on eligible data. Browser save, edit, visual breakdown and delete. fbc8d5d, 02a1115|
|S9 high|GET coverage returned invented progress, fallback identity and an active drill even for empty accounts.|Read authenticated aggregates and actual sessions. Mark private, no-store. Fixed.|Unauthenticated, empty and post-match GET checks. fbc8d5d, 02a1115|
|S10 medium|Missing answer time was imputed as 45 seconds and missing difficulty as medium. Abandoned sessions entered totals.|Exclude unknown measurements from behavioural counts, qualify labels, count completed sessions. Accuracy weights unchanged.|Weak concept and revision suites, completed battle analytics assertion. fbc8d5d, 02a1115, 2ffe756|
|S11 critical|Open profile after draw. Historical correct answers could reset a 30 XP award to a 200 XP floor. Concurrent daily claims read before writing.|Removed repricing on reads. Lock daily claim. Grant badges and XP in one transaction. Fixed.|Three claims produce one reward. Profile and Dashboard retain draw plus one login award. 2ffe756|
|S12 high|Final mobile Visual Breakdown button was obscured by bottom navigation.|Reserve space and scroll margins. Fixed.|390×844 browser retested through edit, review and deletion. 2ffe756|
|P1 critical|Prototype read state outside finalization, paid XP separately, exposed lobby paper and accepted short banks.|Serialized admission, unique active keys, snapshot validation, locked settlement and masked state. Fixed for tested races.|Concurrent readiness, replay, unauthorized access, late answers and repeated rewards. a68e9d3, 02a1115, 6c0f534|
|P2 high|No working queue, invitation flow, client, provider integration or flag.|Implemented behind disabled server flag. Verified locally.|Two independent Clerk contexts, browser captures and load checks. 00ff1a0, 02a1115, fafbb3f|
|P3 medium|Migration diff showed default Prisma update cascade did not match throttle SQL.|Explicit NoAction in schema. Fixed.|Migration status current and diff empty. 6c0f534|
|R1 high|Reported production instability lacks a route, digest or correlated exception.|Open. Correlate release, route, timestamp and digest against authorized production logs. Reproduce with sanitized data before assigning a cause.|No matching evidence in the checked window. Baseline d738ca8|
|R2 high|Development signup requires an emailed link. Clerk test addresses do not receive links.|Open. Exercise an approved controlled inbox in staging. No auth settings changed.|Two synthetic Clerk development users were provisioned via the official development API and signed out. Public signup itself stopped at link verification.|
|R3 high|Synthetic data and loopback tests cannot establish hosting capacity, real paper quality or cross-region behaviour.|Open. Run isolated preview with representative data, provider permissions, latency, connection and rollback monitoring.|Local evidence below. No concurrency capacity claim.|
|R4 medium|A production-mode fixture run logged 22 aborted battle POSTs and five aborted navigation GETs in Chromium despite complete results.|Open. Trace response completion on preview. Four standalone polling requests completed HTTP 200. Clerk-backed development run logged 67 battle requests at HTTP 200, plus the deliberately offline client request.|No observed duplicate scoring or lost answers. No definitive abort cause identified.|

## PvP feature matrix

|Area|Starting point|Current evidence|
|---|---|---|
|Schema, scoring, answers|Partial and defective|Implemented and verified on local PostgreSQL|
|Random admission, rating preference, queue cancellation and timeout|Missing|Implemented. Browser pairing and refresh, integration ownership tests|
|Friend challenge, acceptance, cancellation, decline and expiration|Schema only|Implemented. Browser rematch and database race tests|
|Lobby, readiness, clock and recovery|Immediate start prototype|Implemented. Shared server timestamps, reload in queue, lobby, countdown and match, temporary offline recovery|
|Results, review, history and forfeit|Partial service, missing screens|Implemented. Two-client result agreement and explicit forfeit|
|XP and diagnostics|Non-atomic prototype|Implemented. One ledger entry per eligible student and one history record each for full games|
|Transport|Proposed Supabase and polling|Polling implemented. No managed push or private socket subscriptions. Opponent connectivity is inferred only from progress, with no presence heartbeat|
|Operations|No release flag|Flag, action logs and local guard tests implemented. Production alerting, extended soak and provider validation pending|

See [the protocol and policy decisions](architecture/pvp-battles.md). Five-second countdown, two-minute lobby, 60-second queue, five-minute invitations, three hundred seconds of play. Ten points per correct answer, equal scores draw and submissions lock. Only full matches count toward learning. First full match per pair in 24 hours receives rewards. No permanent connection is required. Disconnected players keep their original deadline. Both-offline settlement is lazy on the next participant request. The first 100 candidates per subject bound sampling. Bank-wide distribution and individual diagram availability require content QA.

## Verification

The working tree passed `npm run lint`, `npm run typecheck`, `npm run test:all` and `npm run build` with Webpack and placeholder build credentials. Node 24.19 produced 119 unit, 10 ingestion and 58 regression passes, zero skips. The 12 additional unit cases are from the three pre-existing untracked test files. The clean source export on Node 22.24.0 passed `npm ci`, Prisma 7.10 generation, lint, typecheck, Webpack build and all 175 tests (107 unit, 10 ingestion, 58 regression), with zero skips. The local npm client warned about blocked dependency lifecycle scripts and deprecated ESLint 9. The application postinstall completed. No production secrets were used for builds.

- Ran Prisma generate, validate, migrate deploy, migrate status and migrate diff using `prisma7.config.ts`. All ten migrations applied on blank local PostgreSQL. The schema diff was empty after the foreign-key correction.
- Ran `npm run test:battles:browser` with Playwright Chromium and two independent Clerk development sessions on localhost. Both users completed onboarding, loaded the same ten questions, submitted 20 answers, saw complementary 100–90 results, reviewed the paper, sent and accepted a rematch, verified forfeit and opened history. The offline interval deliberately caused a failed POST. No uncaught page errors. Both signed-out sessions returned 307 at Dashboard. The accounts remain in the Clerk development instance. Temporary authentication files were removed.
- Tested desktop 1440×960 and mobile 390×844 for PvP. Core flows used 1440 and 390 widths. Both Clerk contexts completed Mathematics practice and opened Dashboard, Revision, Notes, Progress and profile via leaderboard and rank redirects. A separate local identity fixture covered Physics, Chemistry, failed connectivity, note and revision interactions, disabled-flag 404 and hidden Dashboard link. It also ran the multiplayer flow in a temporary Webpack production-mode copy. The fixture replaced Clerk and skipped type checking in that copy only. The actual app passed independent strict builds.
- Remaining browser gaps include email-link completion, natural token expiration during submission, an extended both-offline timeout, full adversarial event delay testing, physical devices and non-Chromium engines. No claim of complete crash elimination.

### Screenshots

|Screen|Desktop|Mobile|
|---|---|---|
|home|[Desktop](qa/battles/home-desktop.png)|[Mobile](qa/battles/home-mobile.png)|
|queue|[Desktop](qa/battles/queue-desktop.png)|[Mobile](qa/battles/queue-mobile.png)|
|invite|[Desktop](qa/battles/invite-desktop.png)|[Mobile](qa/battles/invite-mobile.png)|
|lobby|[Desktop](qa/battles/lobby-desktop.png)|[Mobile](qa/battles/lobby-mobile.png)|
|countdown|[Desktop](qa/battles/countdown-desktop.png)|[Mobile](qa/battles/countdown-mobile.png)|
|match|[Desktop](qa/battles/match-desktop.png)|[Mobile](qa/battles/match-mobile.png)|
|results|[Desktop](qa/battles/results-desktop.png)|[Mobile](qa/battles/results-mobile.png)|
|review|[Desktop](qa/battles/review-desktop.png)|[Mobile](qa/battles/review-mobile.png)|
|history|[Desktop](qa/battles/history-desktop.png)|[Mobile](qa/battles/history-mobile.png)|

### Performance

Local Clerk development logs measured 61 battle actions at 15 ms median and 41 ms p95. The 20 answer actions had a 16 ms median and 44 ms maximum. Two practice starts measured 14 ms median, 20 answer checks 9 ms median and 18 ms p95, and two completions 29 ms median. Warm mobile server requests took 139 ms for Dashboard, 128 ms for Revision, 93 ms for Notes and 106 ms for Progress, including development framework overhead. These are samples, not network SLAs. Weak concepts run within Dashboard. Standalone analysis latency, database-only query time, client rendering cost, per-question navigation and event delivery percentiles were not instrumented. No reliable production before-and-after comparison is available.

Ran `ISOLATED_LOAD=true npm run test:battles:load` on local PostgreSQL using synthetic accounts. Synchronized waves include throttling and service transactions. Start time advanced in test data after readiness. No browser or internet time is included. One batch per size and other local build activity make small-sample percentiles noisy. Connection counts are database snapshots after each batch.

|Players|Matches|XP entries|Connections|Admission p95 ms|Sync|Ready|Answer|Finish|Review|
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|2|1|2|2|91|8|9|16|48|7|
|8|4|8|8|128|16|21|136|144|19|
|16|8|16|10|198|27|33|72|117|19|

No failed service calls in these waves. The harness asserted 13 matches, 26 awards and 260 learning answers in total. The 10-connection pool is per application process. The admission lock, full snapshot polling, hosted database latency and connection budget are likely limits. This does not establish a supported production player count.

## Runbook

1. Install with `npm ci` on Node 22. Supply `DATABASE_URL` for the application and `DIRECT_URL` for migrations. Set both explicitly to an isolated PostgreSQL database. The seed, multiplayer regression and load tools require localhost or 127.0.0.1 and a database name ending in `_test`. The older regression suite also writes data. Never run it against student records.
2. Run `npx prisma migrate deploy --config prisma7.config.ts`, `npx prisma generate` and `npx tsx scripts/seed-launch-test.ts` for a blank test bank. Confirm `npx prisma migrate status --config prisma7.config.ts` and `npx prisma migrate diff --config prisma7.config.ts --from-config-datasource --to-schema prisma/schema.prisma --script`. Run the four checks above and the isolated load command separately.
3. For browser staging use `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from a Clerk development instance. Use `PVP_ENABLED=true` only in the isolated preview. Run `npx playwright install chromium`. Set `ISOLATED_E2E=true`, `BATTLE_BASE_URL`, `PLAYER_A` and `PLAYER_B` to the test opt-in, preview origin and two independent signed-in Playwright storage-state paths for onboarded students. Keep state files outside Git. Optional `CHROME_PATH` and `SCREENSHOTS` override defaults. Run `npm run test:battles:browser`. Revoke test sessions afterwards. Clerk's [test email guidance](https://clerk.com/docs/guides/development/testing/test-emails-and-phones) explains the separate real-inbox requirement.
4. Before an approved release, inspect the target migration history and backup. Required migrations after revision records are `20261109042946_add_pvp_battles` and `20261216000000_battle_integrity`. The supplied first migration also drops the UserAchievement achievement index and QuizSession questionIds default. Review those changes and check for pre-existing battle tables, duplicate live assignments and legacy matches lacking snapshots. Confirm the backend role can access RLS-protected tables and that public clients cannot. Validate hosted connection limits and select a pooled runtime endpoint. No new realtime vendor is required.
5. After staging gates and separate approval, apply reviewed pending migrations before routing traffic to the generated client, then deploy through the normal main-targeted review and Vercel workflow with PvP disabled. Smoke-test signup, sign-in, onboarding, profile recovery, notes, revision, practice and flag behaviour. Enable only in a controlled environment first. The flag is environment-wide, with no per-user allowlist. Vercel environment changes require a new deployment.
6. Monitor request references, action failure rates, HTTP 5xx, PostgreSQL pool and lock waits, overdue games and reward duplication. Structured battle logs include a reference, operation, error class and deployment SHA when available. No external alert service was installed. Avoid exporting development request logs with payloads.
7. Roll back by disabling the flag and redeploying, or restore the prior compatible application artifact. Keep tables, paper snapshots, ledger and history intact. Timers continue while disabled. Reconciliation on re-entry settles expired matches. A disabled rollout can interrupt active games, so drain games before planned downtime. Use forward repair migrations for schema issues. Do not reset or drop data.

## Version control

Stability branch `fix/application-stability` ends at ad30f9c. The current branch `feat/pvp-completion` descends from that checkpoint and includes later cross-feature corrections. Release these changes together after review. The source base is e16024c. See `git diff --name-status e16024c HEAD` for the complete path manifest, including 18 PNGs. The original 100 staged showcase files, skills-lock.json edit, nine untracked skill directories, marketing/educational-reels and three untracked unit files remain outside the launch commits.

|Commit|Milestone|
|---|---|
|d738ca8|docs: establish launch readiness audit and baseline|
|d75db54|fix: reconcile supplied PvP schema and services with clean generation and unit discovery|
|f7b139d|fix: recover practice requests, serialize XP and restrict profile relinking|
|ad30f9c|fix: stack mobile navigation above student workspaces and wrap note filters|
|a68e9d3|feat: enforce battle admission, synchronized play and atomic settlement in PostgreSQL|
|00ff1a0|feat: add flagged battle screens, reconnect polling and two-context browser coverage|
|fbc8d5d|fix: prevent premature note solutions and replace sample coverage with scoped progress|
|02a1115|feat: record completed battle learning evidence and verify isolated concurrent load|
|2ffe756|fix: preserve ledger balances during reads and keep mobile review controls reachable|
|7564faf|test: pin Playwright and make isolated launch checks repeatable|
|6c0f534|test: cover invitation closure, expiry and repeat rewards and align throttle foreign key|
|fafbb3f|docs: describe deployed-state requirements and capture two-player Clerk browser evidence|

## Hosted staging follow-up

Selected Vercel project `crackr`. Created a separate free Supabase project `crackr-staging` in London with Data API disabled. Applied all ten migrations to an initially empty public schema over the TLS session pooler. Prisma diff returned an empty migration. Verified transaction pooler reads and zero questions. Seven of 18 public tables had RLS enabled. Revoked public schema table and sequence grants from PUBLIC, anon and authenticated on staging and checked zero remaining table grants for those principals. These access changes are specific to staging. Review production access separately. The organisation reported a usage warning.

Vercel rejected a branch override because `feat/pvp-completion` exists only locally. Preview still shares the production entries. Do not trigger a branch deployment in either linked project until isolated. Local staging connection settings are in a private file outside Git at `~/.config/crackr-staging/database.env`. Supply the Supabase CA for TLS verification in the hosted runtime. No production migration or deployment occurred.

## Protected preview verification

This supersedes the previous branch and deployment status. Pushed `feat/pvp-completion`, with automatic Git deployment disabled for this branch in both projects. Added branch-specific database, Clerk development and PvP settings to `crackr` only. Other branches still inherit shared defaults. The [protected preview](https://crackr-hf6bvfi0s-yelliandyemmas-projects.vercel.app) built from cfb54dd and reached Ready. Clean checkout lint and typecheck passed. The separate working tree typecheck reported TS5097 in two untracked files, pendulum-physics.test.ts and shm-superposition.test.ts.

Seeded 60 synthetic questions with 240 options. Both Clerk development accounts completed onboarding. The hosted two-browser battle suite passed through history with 18 screenshots. Database checks confirmed two onboarded profiles, 20 submissions, scores of 100 and 90, and a second match settled after a forfeit. Chromium logged 12 aborted requests plus the intentional offline request. The preview error log query returned no events. The Vercel CLI generated an automation token for protected preview testing.

Hold production. Real inbox signup, real question content, production crash diagnosis, production migration review, hosted load and rollback remain open. The Supabase organisation displayed a usage warning. Keep the staging guard and credentials specific to this branch. No push to main or production migration.

Both synthetic accounts had zero active Clerk sessions after cleanup. Signed-out requests to /dashboard returned HTTP 404 on the protected preview. Verify that response against the intended redirect before release. Temporary browser storage files were removed.
