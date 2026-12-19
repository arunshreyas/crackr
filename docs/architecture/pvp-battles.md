# JEE Battles

Implementation at 16 December 2026. See [launch evidence and release procedure](../LAUNCH_READINESS.md). The original design is preserved at d75db54. Its Supabase broadcasts, dedicated sync route, immediate start and speed tiebreak were proposals. The application currently uses the following protocol.

## Access and transport

The server flag `PVP_ENABLED=true` enables the Dashboard entry, dynamic `/battles` route and `battleAction`. All other values disable them. Clerk proxy protection is supplemented by an onboarded profile check on every action. Commands never accept an acting user ID. The database throttle permits 100 calls per profile per fixed minute including sync. The service logs failure category, deployment SHA when available, operation and request reference. Keep production logs free from payloads. Next development request logging may contain action arguments and must stay private.

The Arena client uses 2.5 second foreground reconciliation, plus visibility, online, start and deadline refreshes. It serializes mutations behind pending reads. There are no client subscriptions, shared personal caches or process-local matches. The client renders elapsed time against a server sample with a half-round-trip offset. Host clocks need synchronization. Connectivity loss never restarts the timer or triggers an automatic loss.

[Vercel Functions support WebSockets](https://vercel.com/changelog/websocket-support-is-now-in-public-beta). A socket deployment needs cross-instance delivery, authentication and reconnection handling. No managed provider was configured. Polling reuses PostgreSQL and avoids purchasing a service. It incurs about 24 reads per visible client per minute, database writes for throttling and up to a polling interval of progress delay plus request time. If this becomes expensive, add private authorized invalidations with the same reconciliation path. Keep answer text and results off broadcasts.

## Transitions

|State or action|Who and when|Effect and retry behaviour|
|---|---|---|
|Search|Onboarded student with subject or mixed PCM|Serialize admissions through a transaction-scoped PostgreSQL advisory lock. Unique user entry, closest rating among 20 oldest compatible candidates. Cancel by owner and entry ID. Search expires in 60 seconds.|
|Invitation|Sender and exact public username|Random UUID, five minutes, five sends per five minutes. Pending duplicates reuse the existing invitation. Only the sender withdraws. Only the recipient accepts or declines. A repeat acceptance never creates another match.|
|Pair|Admission transaction|Require distinct players with no active assignment. Freeze ten complete MCQs, create both participants with unique active user keys, clear competing queue entries and pending invitations. If selection fails the transaction rolls back.|
|WAITING|Both members|Either may leave and cancel. Each confirms readiness once. Unstarted lobbies expire after two minutes.|
|COUNTDOWN|Second confirmation|Persist IN_PROGRESS with a start five seconds ahead and a deadline 300 seconds after start. Expose COUNTDOWN until that instant and withhold questions. Leaving here cancels. Disconnect alone does not cancel.|
|IN_PROGRESS|Member from start inclusive until deadline exclusive|Validate match-scoped question ID and option against snapshot. First answer locks. An insert conflict never increments score. Only the player's own choices and both progress counts are available.|
|COMPLETED|Both finish, deadline reached, or explicit forfeit|Lock the match row before checking state. Earlier terminal transitions are immutable. Completion, active slot release, rewards and history share the same transaction. Forfeit awards the opponent victory. Late calls reconcile without scoring.|
|CANCELLED / EXPIRED|Lobby cancellation or expired preconditions|Release both active keys with no learning or reward credit. A rematch is a new invitation.|

Sync and mutations use membership-scoped reads. The server checks time after acquiring the match lock. No scheduler runs in the background. When both students go offline the next participant request settles an overdue match at the original deadline. Expired searches and challenges are excluded immediately and cleaned on subsequent admission activity. A failed transaction can be retried after reconciliation.

## Paper, scoring and learning

Single-subject papers select ten questions. Mixed papers require four Physics, three Chemistry and three Mathematics questions. Sampling uses up to 100 candidates per subject. Embedded math and diagrams use the shared MathRenderer. The immutable JSON snapshot contains ordered metadata, answers and explanations. Active clients receive a projection with match-local identifiers. Result review returns the original question IDs for Smart Notes, explanations and focused practice.

Each correct answer earns 10 points. Incorrect and blank answers earn zero. Equal scores draw regardless of latency. Only the first fully answered game per pairing in 24 hours pays XP and adjusts ratings. Win, draw and loss pay 50, 30 and 15 XP respectively. Rating deltas are +25, +5 and −15 with a floor of 100. Profile battle counters count rewarded games. Match history lists the latest 20 completions. No entry fees, cash or focus penalties.

A full match writes a closed QuizSession keyed by participant and ten QuizAnswer records per student. Normal scoring is never invoked. These rows enter progress, weak concepts and revision at ordinary weight. No per-question time is inferred from network delays. Rematches contribute new attempts but cannot repeat the same reward inside the window. Partial, forfeited or cancelled games never enter learning history. Separate XP ledger entries reference the match. The profile and dashboard no longer reprice historical answers. Browser controls cannot prevent all outside assistance.

## Operational limits

Admission is globally serialized, so verify lock wait time under realistic load before wider rollout. Sync currently reloads the paper. Long histories, provider round trips, pooled connection limits and database permissions require staging measurements. Review the supplied migration's unrelated index and default changes before applying it. A database role subject to RLS without an appropriate policy cannot use the new tables. Preserve the existing trusted backend role model. Do not open public access to work around permission errors.
