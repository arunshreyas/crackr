import 'server-only';
import type { BattleParticipant } from '@prisma/client';
import { calculateLevel } from '../gamification/config';
import { BATTLE_CONFIG as config } from './config';
import { check, type Tx } from './types';
export function outcome(a: number, b: number) {
  return a === b ? 'DRAW' : a > b ? 'WIN' : 'LOSS';
}
// Called only under the match row lock.
export async function finalize(
  tx: Tx,
  id: string,
  players: BattleParticipant[],
  now: Date,
  forfeitedBy: string | null,
) {
  const [a, b] = players;
  check(players.length === 2);
  const winnerId = forfeitedBy
    ? players.find((p) => p.userId !== forfeitedBy)!.userId
    : a.score === b.score
      ? null
      : a.score > b.score
        ? a.userId
        : b.userId;
  const match = await tx.battleMatch.update({
    where: { id, status: 'IN_PROGRESS' },
    data: {
      status: 'COMPLETED',
      completedAt: now,
      winnerId,
      isDraw: !winnerId,
      forfeitedBy,
    },
  });
  const complete =
    !forfeitedBy &&
    players.every((p) => p.totalAnswered === config.QUESTION_COUNT);
  const submissions = complete
    ? await tx.battleSubmission.findMany({ where: { matchId: id } })
    : [];
  const eligible =
    complete &&
    !(await tx.battleMatch.findFirst({
      where: {
        id: { not: id },
        completedAt: { gte: new Date(+now - 86400000) },
        AND: players.map((p) => ({
          participants: { some: { userId: p.userId, xpAwarded: { gt: 0 } } },
        })),
      },
      select: { id: true },
    }));
  for (const p of players) {
    const result = outcome(p.score, p === a ? b.score : a.score);
    const xp = eligible ? config.XP[result] : 0;
    let ratingChange = 0;
    if (eligible) {
      const profile = await tx.userProfile.update({
        where: { id: p.userId },
        data: {
          xp: { increment: xp },
          battlesPlayed: { increment: 1 },
          ...(result === 'WIN'
            ? { battlesWon: { increment: 1 } }
            : result === 'LOSS'
              ? { battlesLost: { increment: 1 } }
              : { battlesTied: { increment: 1 } }),
        },
      });
      ratingChange = Math.max(
        config.RATING.MINIMUM - profile.battleRating,
        config.RATING[result],
      );
      await tx.userProfile.update({
        where: { id: p.userId },
        data: {
          level: calculateLevel(profile.xp).level,
          battleRating: { increment: ratingChange },
        },
      });
      await tx.xPTransaction.create({
        data: {
          userId: p.userId,
          reason: 'BATTLE_' + result,
          amount: xp,
          sessionId: id,
        },
      });
    }
    // A deterministic, closed history entry feeds existing concept and revision queries.
    // Never call practice scoring or credit a second reward.
    if (complete && match.startedAt) {
      const answers = submissions.filter((s) => s.userId === p.userId);
      check(answers.length === config.QUESTION_COUNT);
      await tx.quizSession.create({
        data: {
          id: 'battle_' + p.id,
          userId: p.userId,
          status: 'COMPLETED',
          chapter: 'JEE Battle',
          subject: match.subject,
          questionIds: match.questionIds,
          totalQuestions: answers.length,
          correctAnswers: p.correctAnswers,
          accuracy: (100 * p.correctAnswers) / answers.length,
          durationSeconds: Math.max(
            1,
            Math.round((+(p.finishedAt ?? now) - +match.startedAt) / 1000),
          ),
          createdAt: match.startedAt,
          completedAt: now,
          lastActivityAt: now,
          xpEarned: xp,
          answers: {
            create: answers.map((s) => ({
              userId: p.userId,
              questionId: s.questionId,
              selectedOption: s.selectedOption,
              isCorrect: s.isCorrect,
              createdAt: s.submittedAt,
            })),
          },
        },
      });
      await tx.userProfile.update({
        where: { id: p.userId },
        data: {
          questionsAnswered: { increment: answers.length },
          questionsCorrect: { increment: p.correctAnswers },
        },
      });
    }
    await tx.battleParticipant.update({
      where: { id: p.id },
      data: {
        activeUserId: null,
        isFinished: true,
        finishedAt: p.finishedAt ?? now,
        xpAwarded: xp,
        ratingChange,
      },
    });
  }
}
