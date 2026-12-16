import 'server-only';
import { prisma, withDatabaseRetry } from '@/lib/server/db';
import { MatchStatus, MatchMode, QuestionSubject } from '@prisma/client';
import { BATTLE_CONFIG } from './config';
import { selectBattleQuestions, getBattleQuestionsByIds } from './questions';
import { applyBattleRewards } from './rewards';
import {
  BattleMatchDetail,
  BattleParticipantSummary,
  BattleSubmissionRecord,
  BattleResults,
  QuestionResultBreakdown,
} from './types';

export interface CreateBattleMatchParams {
  creatorId: string;
  opponentId?: string;
  subject?: QuestionSubject | null;
  mode?: MatchMode;
}

/**
 * Creates a new PvP battle room with frozen questions and registered participants.
 */
export async function createBattleMatch(
  params: CreateBattleMatchParams
): Promise<string> {
  const { creatorId, opponentId, subject = null, mode = MatchMode.FRIEND } = params;

  // 1. Select 10 questions frozen for this match
  const questionIds = await selectBattleQuestions(subject);

  // 2. Persist match and participants atomically
  const match = await withDatabaseRetry(() =>
    prisma.battleMatch.create({
      data: {
        status: opponentId ? MatchStatus.WAITING : MatchStatus.PENDING,
        mode,
        subject,
        questionIds,
        durationSeconds: BATTLE_CONFIG.DURATION_SECONDS,
        participants: {
          create: [
            {
              userId: creatorId,
              role: 'CREATOR',
            },
            ...(opponentId
              ? [
                  {
                    userId: opponentId,
                    role: 'CHALLENGER',
                  },
                ]
              : []),
          ],
        },
      },
      select: { id: true },
    }),
    { operationName: 'createBattleMatch' }
  );

  return match.id;
}

/**
 * Marks a player as joined in the room. When both participants have joined,
 * transitions match status to IN_PROGRESS and starts the server-authoritative countdown.
 */
export async function joinBattleMatch(params: {
  matchId: string;
  userId: string;
}): Promise<void> {
  const { matchId, userId } = params;

  await withDatabaseRetry(async () => {
    const match = await prisma.battleMatch.findUnique({
      where: { id: matchId },
      include: { participants: true },
    });

    if (!match) throw new Error('MATCH_NOT_FOUND: Battle match does not exist.');

    const participant = match.participants.find((p) => p.userId === userId);
    if (!participant) {
      throw new Error('FORBIDDEN: User is not a participant in this battle.');
    }

    const now = new Date();

    // Mark participant as joined
    await prisma.battleParticipant.update({
      where: { id: participant.id },
      data: {
        hasJoined: true,
        joinedAt: participant.joinedAt || now,
        lastActiveAt: now,
      },
    });

    // If both participants have joined and match is WAITING or PENDING, start match!
    const updatedParticipants = await prisma.battleParticipant.findMany({
      where: { matchId },
    });

    if (
      updatedParticipants.length === 2 &&
      updatedParticipants.every((p) => p.hasJoined) &&
      (match.status === MatchStatus.WAITING || match.status === MatchStatus.PENDING)
    ) {
      const expiresAt = new Date(now.getTime() + match.durationSeconds * 1000);

      await prisma.battleMatch.update({
        where: { id: matchId },
        data: {
          status: MatchStatus.IN_PROGRESS,
          startedAt: now,
          expiresAt,
        },
      });
    }
  }, { operationName: 'joinBattleMatch' });
}

/**
 * Authoritative match finalization.
 * Evaluates scores, tiebreakers, ratings, and XP. Protected against duplicate calls.
 */
export async function finalizeBattleMatch(matchId: string): Promise<void> {
  const match = await withDatabaseRetry(() =>
    prisma.battleMatch.findUnique({
      where: { id: matchId },
      include: {
        participants: true,
      },
    }),
    { operationName: 'fetchMatchForFinalization' }
  );

  if (!match) return;

  // Idempotency: if already completed or cancelled, do not re-process rewards
  if (match.status === MatchStatus.COMPLETED || match.status === MatchStatus.CANCELLED) {
    return;
  }

  if (match.participants.length < 2) {
    await prisma.battleMatch.update({
      where: { id: matchId },
      data: { status: MatchStatus.CANCELLED, completedAt: new Date() },
    });
    return;
  }

  const [partA, partB] = match.participants;
  const startedAt = match.startedAt || match.createdAt;

  await applyBattleRewards({
    matchId,
    participantA: partA,
    participantB: partB,
    startedAt,
  });
}

/**
 * Returns full authoritative client-safe match state for a participant.
 * Prevents answer leakage while match is active.
 */
export async function getBattleMatchState(params: {
  matchId: string;
  userId: string;
}): Promise<BattleMatchDetail> {
  const { matchId, userId } = params;

  let match = await withDatabaseRetry(() =>
    prisma.battleMatch.findUnique({
      where: { id: matchId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                battleRating: true,
              },
            },
          },
        },
        submissions: true,
      },
    }),
    { operationName: 'getBattleMatchState' }
  );

  if (!match) {
    throw new Error('MATCH_NOT_FOUND: Battle match does not exist.');
  }

  // Security Check: User must be a participant
  const myParticipant = match.participants.find((p) => p.userId === userId);
  if (!myParticipant) {
    throw new Error('FORBIDDEN: You are not authorized to view this battle match.');
  }

  // Server-authoritative deadline check
  const now = new Date();
  if (
    match.status === MatchStatus.IN_PROGRESS &&
    match.expiresAt &&
    now.getTime() > match.expiresAt.getTime()
  ) {
    await finalizeBattleMatch(matchId);
    // Reload match after finalization
    const reloaded = await prisma.battleMatch.findUnique({
      where: { id: matchId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                battleRating: true,
              },
            },
          },
        },
        submissions: true,
      },
    });
    if (reloaded) match = reloaded;
  }

  const isCompleted = match.status === MatchStatus.COMPLETED;

  // Retrieve questions: ANTI-CHEAT rule: mask answers unless COMPLETED
  const { safeQuestions, fullQuestionsMap } = await getBattleQuestionsByIds(
    match.questionIds,
    isCompleted
  );

  const opponentParticipant = match.participants.find((p) => p.userId !== userId) || null;

  // Map participant details
  const meSummary: BattleParticipantSummary = {
    id: myParticipant.id,
    userId: myParticipant.userId,
    name: myParticipant.user.name,
    username: myParticipant.user.username,
    role: myParticipant.role,
    hasJoined: myParticipant.hasJoined,
    currentQuestionIndex: myParticipant.currentQuestionIndex,
    score: myParticipant.score,
    correctAnswers: myParticipant.correctAnswers,
    totalAnswered: myParticipant.totalAnswered,
    isFinished: myParticipant.isFinished,
    finishedAt: myParticipant.finishedAt ? myParticipant.finishedAt.toISOString() : null,
    rating: myParticipant.user.battleRating,
    ratingChange: myParticipant.ratingChange,
    xpAwarded: myParticipant.xpAwarded,
  };

  const opponentSummary: BattleParticipantSummary | null = opponentParticipant
    ? {
        id: opponentParticipant.id,
        userId: opponentParticipant.userId,
        name: opponentParticipant.user.name,
        username: opponentParticipant.user.username,
        role: opponentParticipant.role,
        hasJoined: opponentParticipant.hasJoined,
        currentQuestionIndex: opponentParticipant.currentQuestionIndex,
        score: opponentParticipant.score,
        correctAnswers: opponentParticipant.correctAnswers,
        totalAnswered: opponentParticipant.totalAnswered,
        isFinished: opponentParticipant.isFinished,
        finishedAt: opponentParticipant.finishedAt
          ? opponentParticipant.finishedAt.toISOString()
          : null,
        rating: opponentParticipant.user.battleRating,
        ratingChange: opponentParticipant.ratingChange,
        xpAwarded: opponentParticipant.xpAwarded,
      }
    : null;

  // Map my submissions
  const mySubmissions: Record<string, BattleSubmissionRecord> = {};
  for (const s of match.submissions) {
    if (s.userId === userId) {
      mySubmissions[s.questionId] = {
        questionId: s.questionId,
        selectedOption: s.selectedOption,
        isCorrect: s.isCorrect,
        timeTakenSeconds: s.timeTakenSeconds,
        submittedAt: s.submittedAt.toISOString(),
      };
    }
  }

  // Calculate remaining seconds
  let remainingSeconds = match.durationSeconds;
  if (match.status === MatchStatus.IN_PROGRESS && match.expiresAt) {
    const msLeft = match.expiresAt.getTime() - now.getTime();
    remainingSeconds = Math.max(0, Math.ceil(msLeft / 1000));
  } else if (isCompleted) {
    remainingSeconds = 0;
  }

  // Build Results breakdown if match is COMPLETED
  let results: BattleResults | null = null;
  if (isCompleted && opponentSummary && opponentParticipant) {
    const startedTime = match.startedAt?.getTime() || match.createdAt.getTime();
    const myFinishTime = myParticipant.finishedAt?.getTime() || match.completedAt?.getTime() || startedTime;
    const oppFinishTime =
      opponentParticipant?.finishedAt?.getTime() || match.completedAt?.getTime() || startedTime;

    const myTimeSeconds = Math.max(1, Math.round((myFinishTime - startedTime) / 1000));
    const opponentTimeSeconds = Math.max(1, Math.round((oppFinishTime - startedTime) / 1000));

    const oppSubmissionsMap = new Map(
      match.submissions.filter((s) => s.userId !== userId).map((s) => [s.questionId, s])
    );

    const breakdown: QuestionResultBreakdown[] = match.questionIds.map((qId) => {
      const q = fullQuestionsMap.get(qId);
      const mySub = mySubmissions[qId];
      const oppSub = oppSubmissionsMap.get(qId);

      return {
        questionId: qId,
        text: q?.text || '',
        chapter: q?.chapter || '',
        subject: q?.subject || QuestionSubject.PHYSICS,
        options: q?.options || [],
        selectedOption: mySub ? mySub.selectedOption : null,
        opponentSelectedOption: oppSub ? oppSub.selectedOption : null,
        correctOption: q?.correctOption || 'A',
        isCorrect: mySub ? mySub.isCorrect : false,
        explanation: q?.explanation || null,
      };
    });

    results = {
      matchId: match.id,
      winnerId: match.winnerId,
      isDraw: match.isDraw,
      isWinner: match.winnerId === userId,
      isLoser: match.winnerId !== null && match.winnerId !== userId,
      myScore: myParticipant.score,
      opponentScore: opponentParticipant.score,
      myCorrect: myParticipant.correctAnswers,
      opponentCorrect: opponentParticipant.correctAnswers,
      myTotalAnswered: myParticipant.totalAnswered,
      opponentTotalAnswered: opponentParticipant.totalAnswered,
      myTimeSeconds,
      opponentTimeSeconds,
      myRatingChange: myParticipant.ratingChange,
      myNewRating: myParticipant.user.battleRating,
      myXpAwarded: myParticipant.xpAwarded,
      breakdown,
    };
  }

  return {
    id: match.id,
    status: match.status,
    mode: match.mode,
    subject: match.subject,
    durationSeconds: match.durationSeconds,
    remainingSeconds,
    startedAt: match.startedAt ? match.startedAt.toISOString() : null,
    expiresAt: match.expiresAt ? match.expiresAt.toISOString() : null,
    completedAt: match.completedAt ? match.completedAt.toISOString() : null,
    winnerId: match.winnerId,
    isDraw: match.isDraw,
    me: meSummary,
    opponent: opponentSummary,
    questions: safeQuestions,
    mySubmissions,
    results,
  };
}
