import 'server-only';
import { prisma, withDatabaseRetry } from '@/lib/server/db';
import { OptionLabel, MatchStatus } from '@prisma/client';
import { BATTLE_CONFIG } from './config';
import { finalizeBattleMatch, getBattleMatchState } from './lifecycle';
import { BattleSubmitAnswerResult } from './types';

export interface SubmitBattleAnswerParams {
  matchId: string;
  userId: string;
  questionId: string;
  selectedOption: OptionLabel;
  timeTakenSeconds?: number;
}

/**
 * Server-authoritatively validates and records an answer submission in a PvP battle.
 * Idempotent: duplicate submissions for the same question return existing results.
 */
export async function submitBattleAnswer(
  params: SubmitBattleAnswerParams
): Promise<BattleSubmitAnswerResult> {
  const { matchId, userId, questionId, selectedOption, timeTakenSeconds } = params;

  if (!matchId || typeof matchId !== 'string') {
    throw new Error('INVALID_INPUT: matchId is required.');
  }
  if (!questionId || typeof questionId !== 'string') {
    throw new Error('INVALID_INPUT: questionId is required.');
  }
  if (!selectedOption || !['A', 'B', 'C', 'D'].includes(selectedOption)) {
    throw new Error('INVALID_OPTION: Option must be A, B, C, or D.');
  }

  // 1. Fetch match and participant
  const match = await withDatabaseRetry(() =>
    prisma.battleMatch.findUnique({
      where: { id: matchId },
      include: {
        participants: true,
      },
    }),
    { operationName: 'fetchMatchForSubmission' }
  );

  if (!match) {
    throw new Error('MATCH_NOT_FOUND: Battle match does not exist.');
  }

  const participant = match.participants.find((p) => p.userId === userId);
  if (!participant) {
    throw new Error('FORBIDDEN: User is not a participant in this match.');
  }

  // Check if match already completed
  if (match.status === MatchStatus.COMPLETED) {
    throw new Error('MATCH_COMPLETED: This battle has already ended.');
  }

  // Check deadline (server-authoritative)
  const now = new Date();
  if (
    match.status !== MatchStatus.IN_PROGRESS ||
    (match.expiresAt && now.getTime() > match.expiresAt.getTime())
  ) {
    await finalizeBattleMatch(matchId);
    throw new Error('MATCH_EXPIRED: The battle timer has expired.');
  }

  // 2. Check if already answered this question (idempotency guard)
  const existingSub = await withDatabaseRetry(() =>
    prisma.battleSubmission.findUnique({
      where: {
        matchId_userId_questionId: {
          matchId,
          userId,
          questionId,
        },
      },
    }),
    { operationName: 'checkExistingBattleSubmission' }
  );

  if (existingSub) {
    return {
      matchId,
      questionId,
      selectedOption: existingSub.selectedOption,
      isCorrect: existingSub.isCorrect,
      currentScore: participant.score,
      totalAnswered: participant.totalAnswered,
      currentQuestionIndex: participant.currentQuestionIndex,
      isFinished: participant.isFinished,
      isMatchCompleted: false,
    };
  }

  // 3. Question validation
  const questionIndex = match.questionIds.indexOf(questionId);
  if (questionIndex === -1) {
    throw new Error('INVALID_QUESTION: Question is not part of this battle match.');
  }

  const question = await withDatabaseRetry(() =>
    prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true, correctOption: true },
    }),
    { operationName: 'fetchQuestionForAnswerEvaluation' }
  );

  if (!question) {
    throw new Error('QUESTION_NOT_FOUND: Question not found in question bank.');
  }

  const isCorrect = question.correctOption === selectedOption;
  const scoreDelta = isCorrect ? BATTLE_CONFIG.POINTS_PER_CORRECT : 0;
  const correctDelta = isCorrect ? 1 : 0;
  const newTotalAnswered = participant.totalAnswered + 1;
  const isFinished = newTotalAnswered >= match.questionIds.length;
  const newQuestionIndex = Math.min(questionIndex + 1, match.questionIds.length);

  // 4. Record submission and update participant in a transaction
  await withDatabaseRetry(async () => {
    await prisma.$transaction([
      prisma.battleSubmission.create({
        data: {
          matchId,
          participantId: participant.id,
          userId,
          questionId,
          questionIndex,
          selectedOption,
          isCorrect,
          timeTakenSeconds: timeTakenSeconds ?? null,
          submittedAt: now,
        },
      }),

      prisma.battleParticipant.update({
        where: { id: participant.id },
        data: {
          score: { increment: scoreDelta },
          correctAnswers: { increment: correctDelta },
          totalAnswered: { increment: 1 },
          currentQuestionIndex: newQuestionIndex,
          lastActiveAt: now,
          ...(isFinished
            ? {
                isFinished: true,
                finishedAt: now,
              }
            : {}),
        },
      }),
    ]);
  }, { operationName: 'recordBattleSubmissionTransaction' });

  // 5. Check if both players are finished
  let isMatchCompleted = false;
  let finalResults = null;

  const allParticipants = await prisma.battleParticipant.findMany({
    where: { matchId },
  });

  const me = allParticipants.find((p) => p.userId === userId);
  const opponent = allParticipants.find((p) => p.userId !== userId);

  if (me?.isFinished && opponent?.isFinished) {
    await finalizeBattleMatch(matchId);
    isMatchCompleted = true;

    const fullState = await getBattleMatchState({ matchId, userId });
    finalResults = fullState.results;
  }

  return {
    matchId,
    questionId,
    selectedOption,
    isCorrect,
    currentScore: (participant.score + scoreDelta),
    totalAnswered: newTotalAnswered,
    currentQuestionIndex: newQuestionIndex,
    isFinished,
    isMatchCompleted,
    results: finalResults,
  };
}
