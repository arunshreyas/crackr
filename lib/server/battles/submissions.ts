import 'server-only';
import type { BattleParticipant } from '@prisma/client';
import { BATTLE_CONFIG as config } from './config';
import { check, type Tx, type Command, type PaperQuestion } from './types';
export async function submitBattleAnswer(
  tx: Tx,
  p: BattleParticipant,
  paper: PaperQuestion[],
  c: Extract<Command, { kind: 'answer' }>,
  now: Date,
) {
  const index = paper.findIndex((_, i) => p.matchId + '.' + i === c.questionId);
  check(index >= 0 && paper[index].options.some((o) => o.label === c.option));
  const isCorrect = paper[index].correctOption === c.option;
  const { count } = await tx.battleSubmission.createMany({
    skipDuplicates: true,
    data: [
      {
        matchId: p.matchId,
        userId: p.userId,
        participantId: p.id,
        questionId: paper[index].id,
        questionIndex: index,
        selectedOption: c.option,
        isCorrect,
        submittedAt: now,
      },
    ],
  });
  if (!count) return;
  const finished = p.totalAnswered + 1 === paper.length;
  const updated = await tx.battleParticipant.update({
    where: { id: p.id },
    data: {
      totalAnswered: { increment: 1 },
      score: { increment: isCorrect ? config.POINTS_PER_CORRECT : 0 },
      correctAnswers: { increment: isCorrect ? 1 : 0 },
      currentQuestionIndex: p.totalAnswered + 1,
      isFinished: finished,
      finishedAt: finished ? now : null,
      lastActiveAt: now,
    },
  });
  Object.assign(p, updated);
}
