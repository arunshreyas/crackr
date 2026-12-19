import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { prisma, withDatabaseRetry } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

function percent(n: number, d: number) {
  return d ? Math.round((100 * n) / d) : 0;
}

export async function GET() {
  try {
    const ctx = await getAuthenticatedUser();
    if (!ctx?.profile.onboardingCompleted)
      return NextResponse.json(
        { success: false, error: 'Sign in and complete onboarding.' },
        { status: ctx ? 403 : 401 },
      );
    const {
      id,
      name,
      username,
      grade,
      stream,
      dailyGoal,
      xp,
      level,
      currentStreak,
      longestStreak,
    } = ctx.profile;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [rows, completedToday, active] = await withDatabaseRetry(() =>
      Promise.all([
        prisma.$queryRaw<
          {
            subject: string;
            chapter: string;
            bank: number;
            seen: number;
            attempts: number;
            correct: number;
          }[]
        >`
        SELECT q.subject::text, q.chapter, count(DISTINCT q.id)::int AS bank,
          count(DISTINCT a."questionId")::int AS seen, count(a.id)::int AS attempts,
          count(a.id) FILTER (WHERE a."isCorrect")::int AS correct
        FROM "Question" q LEFT JOIN "QuizAnswer" a ON a."questionId"=q.id AND a."userId"=${id}
        GROUP BY q.subject,q.chapter ORDER BY q.subject,q.chapter`,
        prisma.quizAnswer.count({
          where: { userId: id, createdAt: { gte: today } },
        }),
        prisma.quizSession.findFirst({
          where: { userId: id, status: 'ACTIVE' },
          orderBy: { lastActivityAt: 'desc' },
          select: {
            id: true,
            subject: true,
            chapter: true,
            totalQuestions: true,
            _count: { select: { answers: true } },
          },
        }),
      ]),
    );
    function sum(
      items: typeof rows,
      key: 'bank' | 'seen' | 'attempts' | 'correct',
    ) {
      return items.reduce((n, r) => n + r[key], 0);
    }
    const subjects = [...new Set(rows.map((r) => r.subject))].map((subject) => {
      const items = rows.filter((r) => r.subject === subject);
      return {
        subject: subject[0] + subject.slice(1).toLowerCase(),
        totalQuestionsAvailable: sum(items, 'bank'),
        coveragePercent: percent(sum(items, 'seen'), sum(items, 'bank')),
        masteryPercent: percent(sum(items, 'correct'), sum(items, 'attempts')),
        chapters: items.map((r) => ({
          id: subject + '::' + r.chapter,
          name: r.chapter,
          domain: subject,
          totalQuestions: r.bank,
          weight: percent(r.bank, sum(items, 'bank')),
          status:
            r.seen === r.bank ? 'completed' : r.seen ? 'in-progress' : 'queued',
          progressPercent: percent(r.seen, r.bank),
        })),
      };
    });
    const answered = sum(rows, 'attempts'),
      correct = sum(rows, 'correct');
    return NextResponse.json(
      {
        success: true,
        profile: {
          id,
          name,
          username,
          grade,
          stream,
          exam: 'JEE Main',
          dailyGoal,
          xp,
          level,
          currentStreak,
          longestStreak,
        },
        coverage: {
          overallCoveragePercent: percent(sum(rows, 'seen'), sum(rows, 'bank')),
          overallMasteryPercent: percent(correct, answered),
          questionsAnswered: answered,
          questionsCorrect: correct,
          accuracyPercent: percent(correct, answered),
          dailyGoalProgress: {
            target: dailyGoal,
            completedToday,
            percent: Math.min(100, percent(completedToday, dailyGoal)),
          },
          subjects,
          activeDrill: active
            ? {
                id: active.id,
                subject: active.subject,
                topic: active.chapter,
                domain: active.subject,
                questionsTotal: active.totalQuestions,
                questionsCompleted: active._count.answers,
                timeRemainingMin: null,
              }
            : null,
        },
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    console.error({
      event: 'coverage_failed',
      type: error instanceof Error ? error.name : 'unknown',
    });
    return NextResponse.json(
      { success: false, error: 'Failed to compute coverage metrics' },
      { status: 503 },
    );
  }
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error:
        'Method Not Allowed. Direct practice and stat mutations are disabled. Use authenticated practice actions instead.',
    },
    { status: 405 },
  );
}
