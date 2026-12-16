import 'server-only';
import { prisma, withDatabaseRetry } from '@/lib/server/db';
import { BATTLE_CONFIG } from './config';
import { awardXp } from '@/lib/server/gamification/service';

export interface FinalizeRewardsInput {
  matchId: string;
  participantA: {
    id: string;
    userId: string;
    score: number;
    correctAnswers: number;
    totalAnswered: number;
    finishedAt: Date | null;
  };
  participantB: {
    id: string;
    userId: string;
    score: number;
    correctAnswers: number;
    totalAnswered: number;
    finishedAt: Date | null;
  };
  startedAt: Date;
}

export interface FinalizeRewardsResult {
  winnerId: string | null;
  isDraw: boolean;
  participantARatingChange: number;
  participantBRatingChange: number;
  participantAXp: number;
  participantBXp: number;
}

/**
 * Authoritatively computes and applies match outcome, competitive rating,
 * and XP rewards in an idempotent manner.
 */
export async function applyBattleRewards(
  input: FinalizeRewardsInput
): Promise<FinalizeRewardsResult> {
  const { matchId, participantA, participantB } = input;

  // Determine outcome
  let winnerId: string | null = null;
  let isDraw = false;

  if (participantA.score > participantB.score) {
    winnerId = participantA.userId;
  } else if (participantB.score > participantA.score) {
    winnerId = participantB.userId;
  } else {
    // Scores are tied: tiebreak by faster completion time
    const timeA = participantA.finishedAt ? participantA.finishedAt.getTime() : Infinity;
    const timeB = participantB.finishedAt ? participantB.finishedAt.getTime() : Infinity;

    if (timeA < timeB) {
      winnerId = participantA.userId;
    } else if (timeB < timeA) {
      winnerId = participantB.userId;
    } else {
      isDraw = true;
      winnerId = null;
    }
  }

  // Calculate rating changes
  let ratingChangeA = 0;
  let ratingChangeB = 0;
  let xpA = 0;
  let xpB = 0;

  if (isDraw) {
    ratingChangeA = BATTLE_CONFIG.RATING.DRAW;
    ratingChangeB = BATTLE_CONFIG.RATING.DRAW;
    xpA = BATTLE_CONFIG.XP.DRAW;
    xpB = BATTLE_CONFIG.XP.DRAW;
  } else if (winnerId === participantA.userId) {
    ratingChangeA = BATTLE_CONFIG.RATING.WIN;
    ratingChangeB = BATTLE_CONFIG.RATING.LOSS;
    xpA = BATTLE_CONFIG.XP.WIN;
    xpB = BATTLE_CONFIG.XP.LOSS;
  } else {
    ratingChangeA = BATTLE_CONFIG.RATING.LOSS;
    ratingChangeB = BATTLE_CONFIG.RATING.WIN;
    xpA = BATTLE_CONFIG.XP.LOSS;
    xpB = BATTLE_CONFIG.XP.WIN;
  }

  // Fetch current user profiles for bounded rating updates
  const [userA, userB] = await withDatabaseRetry(() =>
    Promise.all([
      prisma.userProfile.findUnique({
        where: { id: participantA.userId },
        select: { id: true, battleRating: true },
      }),
      prisma.userProfile.findUnique({
        where: { id: participantB.userId },
        select: { id: true, battleRating: true },
      }),
    ]),
    { operationName: 'fetchBattleProfilesForRewards' }
  );

  const newRatingA = Math.max(
    BATTLE_CONFIG.RATING.MINIMUM,
    (userA?.battleRating ?? BATTLE_CONFIG.RATING.INITIAL) + ratingChangeA
  );
  const newRatingB = Math.max(
    BATTLE_CONFIG.RATING.MINIMUM,
    (userB?.battleRating ?? BATTLE_CONFIG.RATING.INITIAL) + ratingChangeB
  );

  // Apply updates transactionally
  await withDatabaseRetry(async () => {
    await prisma.$transaction([
      // Update match record
      prisma.battleMatch.update({
        where: { id: matchId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          winnerId,
          isDraw,
        },
      }),

      // Update Participant A
      prisma.battleParticipant.update({
        where: { id: participantA.id },
        data: {
          isFinished: true,
          finishedAt: participantA.finishedAt || new Date(),
          ratingChange: ratingChangeA,
          xpAwarded: xpA,
        },
      }),

      // Update Participant B
      prisma.battleParticipant.update({
        where: { id: participantB.id },
        data: {
          isFinished: true,
          finishedAt: participantB.finishedAt || new Date(),
          ratingChange: ratingChangeB,
          xpAwarded: xpB,
        },
      }),

      // Update User A Profile
      prisma.userProfile.update({
        where: { id: participantA.userId },
        data: {
          battleRating: newRatingA,
          battlesPlayed: { increment: 1 },
          ...(isDraw
            ? { battlesTied: { increment: 1 } }
            : winnerId === participantA.userId
              ? { battlesWon: { increment: 1 } }
              : { battlesLost: { increment: 1 } }),
        },
      }),

      // Update User B Profile
      prisma.userProfile.update({
        where: { id: participantB.userId },
        data: {
          battleRating: newRatingB,
          battlesPlayed: { increment: 1 },
          ...(isDraw
            ? { battlesTied: { increment: 1 } }
            : winnerId === participantB.userId
              ? { battlesWon: { increment: 1 } }
              : { battlesLost: { increment: 1 } }),
        },
      }),
    ]);
  }, { operationName: 'applyBattleRewardsTransaction' });

  // Distribute Crackrr XP with audited transactions (non-blocking)
  try {
    await Promise.all([
      awardXp(
        participantA.userId,
        xpA,
        isDraw ? 'BATTLE_DRAW' : winnerId === participantA.userId ? 'BATTLE_VICTORY' : 'BATTLE_PARTICIPATION',
        matchId
      ),
      awardXp(
        participantB.userId,
        xpB,
        isDraw ? 'BATTLE_DRAW' : winnerId === participantB.userId ? 'BATTLE_VICTORY' : 'BATTLE_PARTICIPATION',
        matchId
      ),
    ]);
  } catch (err) {
    console.error('Failed to award battle XP transactions:', err);
  }

  return {
    winnerId,
    isDraw,
    participantARatingChange: ratingChangeA,
    participantBRatingChange: ratingChangeB,
    participantAXp: xpA,
    participantBXp: xpB,
  };
}
