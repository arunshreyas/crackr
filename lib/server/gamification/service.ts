import 'server-only';
import { prisma } from '@/lib/server/db';
import {
  DAILY_LOGIN_REWARDS,
  V1_ACHIEVEMENTS,
  calculateLevel,
} from './config';

/**
 * Idempotently seeds base V1 achievements into the PostgreSQL database.
 */
export async function ensureAchievementsSeeded(): Promise<void> {
  const achDelegate = prisma.achievement;

  if (!achDelegate) return;

  for (const ach of V1_ACHIEVEMENTS) {
    try {
      await achDelegate.upsert({
        where: { code: ach.code },
        update: {
          title: ach.title,
          description: ach.description,
          icon: ach.icon,
          xpReward: ach.xpReward,
          category: ach.category,
          requirementValue: ach.requirementValue,
        },
        create: {
          code: ach.code,
          title: ach.title,
          description: ach.description,
          icon: ach.icon,
          xpReward: ach.xpReward,
          category: ach.category,
          requirementValue: ach.requirementValue,
        },
      });
    } catch {
      // Ignore if already seeded
    }
  }
}

/**
 * Updates streak tracking server-side based on actual calendar days practiced.
 */
export async function updateStreakOnPractice(userId: string): Promise<number> {
  const now = new Date();
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { currentStreak: true, longestStreak: true, lastPracticeAt: true },
  });

  if (!user) return 0;

  let currentStreak = user.currentStreak;
  let longestStreak = user.longestStreak;

  if (!user.lastPracticeAt) {
    currentStreak = 1;
  } else {
    const lastDate = new Date(user.lastPracticeAt);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfLast = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());

    const diffDays = Math.round(
      (startOfToday.getTime() - startOfLast.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      // Already practiced today, streak unchanged
    } else if (diffDays === 1) {
      // Consecutive day
      currentStreak += 1;
    } else {
      // Missed a day
      currentStreak = 1;
    }
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  await prisma.userProfile.update({
    where: { id: userId },
    data: {
      currentStreak,
      longestStreak,
      lastPracticeAt: now,
    },
  });

  return currentStreak;
}

export interface UnlockedAchievementInfo {
  code: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

/**
 * Evaluates achievement requirements and awards new achievements atomically.
 */
export async function checkAndUnlockAchievements(
  userId: string,
  context?: {
    sessionId?: string;
    sessionAccuracy?: number;
    sessionQuestions?: number;
  }
): Promise<UnlockedAchievementInfo[]> {
  const achDelegate = prisma.achievement;
  const userAchDelegate = prisma.userAchievement;

  if (!achDelegate || !userAchDelegate) return [];

  // Fetch already unlocked achievement IDs
  let unlockedCodes = new Set<string>();
  try {
    const unlocked = await userAchDelegate.findMany({
      where: { userId },
      select: { achievement: { select: { code: true } } },
    });
    unlockedCodes = new Set(
      unlocked
        .map((u: { achievement?: { code?: string } | null }) => u.achievement?.code)
        .filter((code): code is string => Boolean(code))
    );
  } catch {
    // Continue with empty set if query fails
  }

  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    include: {
      answers: { select: { id: true, isCorrect: true, createdAt: true } },
      sessions: { select: { id: true, accuracy: true, totalQuestions: true } },
    },
  });

  if (!user) return [];

  const totalAnswered = user.questionsAnswered;
  const streak = user.currentStreak;
  const sessionsCount = user.sessions.length;

  const newlyUnlocked: UnlockedAchievementInfo[] = [];

  // Helper to unlock an achievement
  async function grantAchievement(code: string) {
    if (unlockedCodes.has(code)) return;

    const ach = await achDelegate.findUnique({ where: { code } });
    if (!ach) return;
    const granted = await prisma.$transaction(async tx => {
      const created = await tx.userAchievement.createMany({
        data: [{ userId, achievementId: ach.id }], skipDuplicates: true,
      });
      if (!created.count) return false;
      if (ach.xpReward > 0) {
        const profile = await tx.userProfile.update({
          where: { id: userId }, data: { xp: { increment: ach.xpReward } }, select: { xp: true },
        });
        await tx.userProfile.update({
          where: { id: userId }, data: { level: calculateLevel(profile.xp).level },
        });
        await tx.xPTransaction.create({ data: {
          userId, amount: ach.xpReward, reason: 'ACHIEVEMENT_' + code, sessionId: context?.sessionId,
        } });
      }
      return true;
    });
    if (!granted) return;
    unlockedCodes.add(code);
    newlyUnlocked.push({
      code: ach.code, title: ach.title, description: ach.description, icon: ach.icon, xpReward: ach.xpReward,
    });
  }

  // 1. First Crack (1 question)
  if (totalAnswered >= 1) {
    await grantAchievement('FIRST_CRACK');
  }

  // 2. Getting Started (1 session)
  if (sessionsCount >= 1) {
    await grantAchievement('GETTING_STARTED');
  }

  // 3. 100 Club
  if (totalAnswered >= 100) {
    await grantAchievement('HUNDRED_CLUB');
  }

  // 4. 500 Club
  if (totalAnswered >= 500) {
    await grantAchievement('FIVE_HUNDRED_CLUB');
  }

  // 5. Century (1,000 questions)
  if (totalAnswered >= 1000) {
    await grantAchievement('CENTURY');
  }

  // 6. Perfect Session
  if (
    context &&
    context.sessionQuestions &&
    context.sessionQuestions >= 5 &&
    context.sessionAccuracy === 100
  ) {
    await grantAchievement('PERFECT_SESSION');
  }

  // 7. On Fire (3-day streak)
  if (streak >= 3) {
    await grantAchievement('ON_FIRE');
  }

  // 8. Week Strong (7-day streak)
  if (streak >= 7) {
    await grantAchievement('WEEK_STRONG');
  }

  return newlyUnlocked;
}

export interface DailyLoginStatus {
  claimedToday: boolean;
  newlyClaimed: boolean;
  rewardXp: number;
  streakDay: number;
  totalXp: number;
  level: number;
  rewardsTrack: Array<{
    day: number;
    xp: number;
    title: string;
    isClaimed: boolean;
    isCurrent: boolean;
  }>;
}

/**
 * Checks and authoritatively claims the user's daily login reward.
 * Idempotent: Can be called whenever the user loads their dashboard/app.
 */
export async function checkAndClaimDailyLoginReward(userId: string): Promise<DailyLoginStatus> {
  return prisma.$transaction(async tx => {
    // Claim lookup and profile update share the same lock, including across tabs.
    await tx.$queryRaw`SELECT id FROM "UserProfile" WHERE id = ${userId} FOR UPDATE`;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    startOfToday.setHours(0, 0, 0, 0);

    // 1. Fetch user profile
    const user = await tx.userProfile.findUnique({
      where: { id: userId },
      select: {
        id: true,
        xp: true,
        level: true,
        currentStreak: true,
        longestStreak: true,
        lastPracticeAt: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // 2. Check if already claimed today
    const todayTx = await tx.xPTransaction.findFirst({
      where: {
        userId,
        reason: { startsWith: 'DAILY_LOGIN' },
        createdAt: { gte: startOfToday },
      },
    });

    // Calculate user streak day (1 to 7 cycle)
    const currentStreak = Math.max(1, user.currentStreak || 1);
    const streakDay = ((currentStreak - 1) % 7) + 1;
    const rewardConfig = DAILY_LOGIN_REWARDS.find((r) => r.day === streakDay) || DAILY_LOGIN_REWARDS[0];

    if (todayTx) {
      return {
        claimedToday: true,
        newlyClaimed: false,
        rewardXp: todayTx.amount,
        streakDay,
        totalXp: user.xp,
        level: user.level,
        rewardsTrack: DAILY_LOGIN_REWARDS.map((r) => ({
          day: r.day,
          xp: r.xp,
          title: r.title,
          isClaimed: r.day <= streakDay,
          isCurrent: r.day === streakDay,
        })),
      };
    }

    // 3. Atomically grant today's daily login reward
    const rewardXp = rewardConfig.xp;
    const newTotalXp = user.xp + rewardXp;
    const { level: newLevel } = calculateLevel(newTotalXp);

    await Promise.all([
      tx.xPTransaction.create({
        data: {
          userId,
          amount: rewardXp,
          reason: `DAILY_LOGIN_DAY_${streakDay}`,
        },
      }),
      tx.userProfile.update({
        where: { id: userId },
        data: {
          xp: newTotalXp,
          level: newLevel,
        },
      }),
    ]);

    return {
      claimedToday: true,
      newlyClaimed: true,
      rewardXp,
      streakDay,
      totalXp: newTotalXp,
      level: newLevel,
      rewardsTrack: DAILY_LOGIN_REWARDS.map((r) => ({
        day: r.day,
        xp: r.xp,
        title: r.title,
        isClaimed: r.day <= streakDay,
        isCurrent: r.day === streakDay,
      })),
    };
  });
}
