import 'server-only';
import { prisma, withDatabaseRetry } from '@/lib/server/db';
import { QuestionSubject, OptionLabel } from '@prisma/client';
import { ClientSafeQuestion } from '@/lib/server/questions/service';
import { BATTLE_CONFIG } from './config';

/**
 * Selects 10 authentic questions for a PvP battle.
 * Questions are frozen and ordered identically for both players.
 */
export async function selectBattleQuestions(
  subject?: QuestionSubject | null
): Promise<string[]> {
  const totalNeeded = BATTLE_CONFIG.QUESTION_COUNT;

  return withDatabaseRetry(async () => {
    if (subject) {
      // 10 questions from the designated subject
      const questions = await prisma.question.findMany({
        where: {
          type: 'MCQ',
          subject,
          options: { some: {} },
        },
        select: { id: true },
        take: totalNeeded * 5,
      });

      if (questions.length === 0) {
        throw new Error(`NO_QUESTIONS: No questions available for subject ${subject}`);
      }

      // Shuffle and pick 10
      const shuffled = questions.sort(() => Math.random() - 0.5);
      return shuffled.slice(0, totalNeeded).map((q) => q.id);
    } else {
      // Balanced mixed JEE paper: 4 Physics, 3 Chemistry, 3 Mathematics
      const [phys, chem, math] = await Promise.all([
        prisma.question.findMany({
          where: { type: 'MCQ', subject: QuestionSubject.PHYSICS, options: { some: {} } },
          select: { id: true },
          take: 20,
        }),
        prisma.question.findMany({
          where: { type: 'MCQ', subject: QuestionSubject.CHEMISTRY, options: { some: {} } },
          select: { id: true },
          take: 20,
        }),
        prisma.question.findMany({
          where: { type: 'MCQ', subject: QuestionSubject.MATHEMATICS, options: { some: {} } },
          select: { id: true },
          take: 20,
        }),
      ]);

      const pickRandom = (arr: { id: string }[], count: number) =>
        arr.sort(() => Math.random() - 0.5).slice(0, count).map((q) => q.id);

      const pIds = pickRandom(phys, 4);
      const cIds = pickRandom(chem, 3);
      const mIds = pickRandom(math, 3);

      const combined = [...pIds, ...cIds, ...mIds];

      // If we don't have enough balanced questions, fallback to any available MCQ questions
      if (combined.length < totalNeeded) {
        const fallback = await prisma.question.findMany({
          where: { type: 'MCQ', options: { some: {} } },
          select: { id: true },
          take: totalNeeded * 2,
        });
        const existing = new Set(combined);
        for (const f of fallback) {
          if (!existing.has(f.id)) {
            combined.push(f.id);
            existing.add(f.id);
          }
          if (combined.length >= totalNeeded) break;
        }
      }

      // Interleave/shuffle the questions so players experience a realistic JEE mix
      return combined.sort(() => Math.random() - 0.5).slice(0, totalNeeded);
    }
  }, { operationName: 'selectBattleQuestions' });
}

/**
 * Loads questions by their frozen IDs preserving the exact order.
 * Strictly omits correctOption and explanation when includeAnswers is false (ANTI-CHEAT).
 */
export async function getBattleQuestionsByIds(
  questionIds: string[],
  includeAnswers: boolean = false
): Promise<{
  safeQuestions: ClientSafeQuestion[];
  fullQuestionsMap: Map<string, {
    id: string;
    text: string;
    chapter: string;
    subject: QuestionSubject;
    options: { id: string; label: OptionLabel; text: string; position: number }[];
    correctOption: OptionLabel;
    explanation: string | null;
  }>;
}> {
  if (!questionIds || questionIds.length === 0) {
    return { safeQuestions: [], fullQuestionsMap: new Map() };
  }

  const rawQuestions = await withDatabaseRetry(() =>
    prisma.question.findMany({
      where: { id: { in: questionIds } },
      select: {
        id: true,
        text: true,
        subject: true,
        chapter: true,
        topic: true,
        year: true,
        paperTitle: true,
        difficulty: true,
        correctOption: true,
        explanation: true,
        options: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            label: true,
            text: true,
            position: true,
          },
        },
      },
    }),
    { operationName: 'getBattleQuestionsByIds' }
  );

  const rawMap = new Map(rawQuestions.map((q) => [q.id, q]));
  const safeQuestions: ClientSafeQuestion[] = [];
  const fullQuestionsMap = new Map();

  for (const qId of questionIds) {
    const q = rawMap.get(qId);
    if (!q) continue;

    fullQuestionsMap.set(q.id, {
      id: q.id,
      text: q.text,
      chapter: q.chapter,
      subject: q.subject,
      options: q.options,
      correctOption: q.correctOption,
      explanation: q.explanation,
    });

    safeQuestions.push({
      id: q.id,
      text: q.text,
      subject: q.subject,
      chapter: q.chapter,
      topic: q.topic,
      year: q.year,
      paperTitle: q.paperTitle,
      difficulty: q.difficulty,
      options: q.options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        text: opt.text,
        position: opt.position,
      })),
      ...(includeAnswers
        ? {
            correctOption: q.correctOption,
            explanation: q.explanation,
          }
        : {}),
    } as ClientSafeQuestion);
  }

  return { safeQuestions, fullQuestionsMap };
}
