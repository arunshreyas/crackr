import 'server-only';
import { randomInt } from 'node:crypto';
import type { QuestionSubject } from '@prisma/client';
import { BATTLE_CONFIG as config } from './config';
import { check, type PaperQuestion, type Tx } from './types';
export function validQuestion(q: PaperQuestion) {
  return (
    !!q.text.trim() &&
    !!q.chapter.trim() &&
    q.options.length === 4 &&
    ['A', 'B', 'C', 'D'].every((label) =>
      q.options.some((o) => o.label === label && o.text.trim()),
    ) &&
    q.options.some((o) => o.label === q.correctOption)
  );
}
export function mask(q: PaperQuestion) {
  const {
    id,
    text,
    subject,
    chapter,
    topic,
    year,
    paperTitle,
    difficulty,
    options,
  } = q;
  return {
    id,
    text,
    subject,
    chapter,
    topic,
    year,
    paperTitle,
    difficulty,
    options,
  };
}
export async function selectBattleQuestions(
  tx: Tx,
  subject: QuestionSubject | null,
) {
  const paper: PaperQuestion[] = [];
  const groups: [QuestionSubject, number][] = subject
    ? [[subject, config.QUESTION_COUNT]]
    : [
        ['PHYSICS', 4],
        ['CHEMISTRY', 3],
        ['MATHEMATICS', 3],
      ];
  for (const [subject, count] of groups) {
    const candidates = await tx.question.findMany({
      where: { type: 'MCQ', subject },
      take: 100,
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
          select: { id: true, label: true, text: true, position: true },
        },
      },
    });
    const pool = candidates.filter(validQuestion);
    check(
      pool.length >= count,
      'Too few complete questions. Try a different subject.',
    );
    for (let i = 0; i < count; i++)
      paper.push(pool.splice(randomInt(pool.length), 1)[0]);
  }
  return paper;
}
