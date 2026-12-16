# Crackrr PvP Battles Architecture Specification

## 1. Executive Summary

The PvP Battles system delivers real-time 1v1 competitive JEE problem solving between students on Crackrr. Players compete head-to-head on the same 10 curated JEE questions with server-authoritative timers, anti-cheat answer masking, dual-player progress tracking, and resilient state recovery.

---

## 2. System Architecture & Boundaries

```mermaid
flowchart TD
    subgraph Client Layer
        A1[Player 1 Browser / Next.js Client]
        A2[Player 2 Browser / Next.js Client]
    end

    subgraph Server Actions & API Handlers
        B1[app/actions/battles.ts]
        B2[app/api/battles/[matchId]/sync/route.ts]
    end

    subgraph Domain Services [lib/server/battles/]
        C1[lifecycle.ts - Match Lifecycle & State Machine]
        C2[invites.ts - Friend Challenges & Discovery]
        C3[matchmaking.ts - Atomic Queue & Pairing]
        C4[submissions.ts - Answer Verification & Scoring]
        C5[rewards.ts - Rating & XP Calculations]
    end

    subgraph Realtime & Synchronization
        D1[Supabase Realtime Channel: battles:{matchId}]
        D2[HTTP Sync & Polling Fallback]
    end

    subgraph Database Layer [PostgreSQL via Prisma 7]
        E1[(BattleMatch)]
        E2[(BattleParticipant)]
        E3[(BattleSubmission)]
        E4[(BattleInvite)]
        E5[(BattleQueueEntry)]
        E6[(UserProfile)]
    end

    A1 -->|Server Actions / Polling| B1
    A2 -->|Server Actions / Polling| B1
    A1 <-->|Presence & Broadcast| D1
    A2 <-->|Presence & Broadcast| D1
    A1 -->|State Fallback| B2
    A2 -->|State Fallback| B2
    B1 --> C1 & C2 & C3 & C4 & C5
    B2 --> C1
    C1 & C2 & C3 & C4 & C5 --> E1 & E2 & E3 & E4 & E5 & E6
```

---

## 3. Core Entities & Data Schema

### 3.1 BattleMatch
- `id`: CUID primary key
- `status`: `PENDING` | `WAITING` | `IN_PROGRESS` | `COMPLETED` | `CANCELLED` | `EXPIRED`
- `mode`: `FRIEND` | `RANDOM`
- `subject`: `QuestionSubject?` (PHYSICS, CHEMISTRY, MATHEMATICS, or mixed if null)
- `questionIds`: Array of 10 question IDs frozen at match start
- `durationSeconds`: Server-enforced total match duration (default: 300 seconds / 5 minutes)
- `startedAt`: Timestamp when both players joined and battle timer begins
- `expiresAt`: Server deadline (`startedAt + durationSeconds`)
- `completedAt`: Timestamp when match concludes
- `winnerId`: User ID of winner, or null if tie
- `isDraw`: True if both players score equally and tie

### 3.2 BattleParticipant
- `id`: CUID primary key
- `matchId`: Reference to `BattleMatch`
- `userId`: Reference to `UserProfile`
- `role`: `CREATOR` | `CHALLENGER` | `PLAYER`
- `hasJoined`: True when user opens battle room
- `joinedAt`: Timestamp when user joined
- `currentQuestionIndex`: Current question index (0..9)
- `score`: Total points earned (10 points per correct answer)
- `correctAnswers`: Number of correct answers (0..10)
- `totalAnswered`: Total questions submitted (0..10)
- `isFinished`: True if finished all 10 questions or expired
- `finishedAt`: Completion timestamp
- `lastActiveAt`: Heartbeat timestamp for presence detection
- `ratingChange`: Rating points gained or lost (+25 / -15 / +5)
- `xpAwarded`: Crackrr XP awarded (+50 / +15 / +30)
- Unique: `[matchId, userId]`

### 3.3 BattleSubmission
- `id`: CUID primary key
- `matchId`: Reference to `BattleMatch`
- `participantId`: Reference to `BattleParticipant`
- `userId`: Reference to `UserProfile`
- `questionId`: Reference to `Question`
- `questionIndex`: Integer index (0..9)
- `selectedOption`: `A` | `B` | `C` | `D`
- `isCorrect`: Server-computed boolean
- `timeTakenSeconds`: Elapsed seconds for question
- `submittedAt`: Timestamp of submission
- Unique: `[matchId, userId, questionId]`

### 3.4 BattleInvite
- `id`: CUID primary key
- `matchId`: Reference to `BattleMatch?`
- `senderId`: Reference to sender `UserProfile`
- `receiverId`: Reference to receiver `UserProfile`
- `status`: `PENDING` | `ACCEPTED` | `DECLINED` | `EXPIRED` | `CANCELLED`
- `expiresAt`: Expiration timestamp (default: 5 minutes)
- Unique active constraint / index for deduplication

### 3.5 BattleQueueEntry
- `id`: CUID primary key
- `userId`: Reference to `UserProfile` (Unique constraint)
- `subject`: `QuestionSubject?`
- `rating`: Player rating for fair pairing
- `status`: `WAITING` | `MATCHED` | `CANCELLED` | `TIMEOUT`
- `matchedMatchId`: Assigned match ID when paired

---

## 4. Anti-Cheat & Security Invariants

1. **Answer Masking**: During active gameplay (`status !== COMPLETED`), all endpoints and server actions strip `correctOption` and `explanation` from questions. Neither player can inspect network payloads to gain answers.
2. **Server-Authoritative Clock**:
   - `match.expiresAt` is set strictly on the server (`now + durationSeconds`).
   - Any submission received after `match.expiresAt` is rejected with `MATCH_EXPIRED` and triggers match finalization.
   - Client clock tampering has zero effect on match timer or expiration.
3. **Server-Authoritative Evaluation**:
   - Client payload contains only `{ matchId, questionId, selectedOption, timeTakenSeconds }`.
   - The server verifies correctness by querying the authoritative `Question.correctOption` in PostgreSQL.
   - Client cannot supply score, isCorrect, or manipulate results.
4. **Idempotency & Replay Protection**:
   - Database unique constraint on `[matchId, userId, questionId]` prevents multiple answers to the same question.
   - Duplicate submissions return the existing recorded submission idempotently without inflating score or progress.
5. **Multi-Tenant Scoping**:
   - All actions require authentication (`requireAuthenticatedUser()`).
   - Only participants linked in `BattleParticipant` can read or write to `BattleMatch`.
   - Third-party users cannot view or submit answers to matches they do not belong to.
6. **Double-Finalization Guard**:
   - Finalization and reward calculation execute inside a database transaction checking `match.status === IN_PROGRESS`.
   - Subsequent finalization requests return existing results without double-granting rating or XP.

---

## 5. Realtime Transport & Fallback Recovery Protocol

1. **Primary Realtime Layer (Supabase Realtime)**:
   - Topic: `battles:{matchId}`
   - Broadcast events:
     - `PLAYER_JOINED`: Opponent entered the room.
     - `PLAYER_PROGRESS`: Opponent answered question N (score remains masked or displayed as points earned without revealing specific option chosen).
     - `PLAYER_FINISHED`: Opponent completed all 10 questions.
     - `MATCH_FINALIZED`: Match concluded with final scores and winner.
2. **Authoritative Resilience & Fallback Layer**:
   - The PostgreSQL database remains the single source of truth.
   - The battle client runs a background polling reconciler (every 2.5 seconds) against `/api/battles/[matchId]/sync` or server action.
   - If Supabase Realtime is disconnected, misconfigured, or drops packets, the polling reconciler keeps both players synchronized seamlessly.
   - Reconnecting after browser refresh or network switch immediately re-hydrates full match state from PostgreSQL.
