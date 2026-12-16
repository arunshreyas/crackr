import 'server-only';
import { prisma } from '../db';
import { BATTLE_CONFIG as config } from './config';
import { matchmake } from './matching';
import { mask } from './questions';
import { finalize } from './rewards';
import { submitBattleAnswer } from './submissions';
import {
  check,
  validate,
  type Command,
  type PaperQuestion,
  type Tx,
} from './types';

export async function throttle(userId: string) {
  const [row] = await prisma.$queryRaw<{ requests: number }[]>`
 INSERT INTO "BattleThrottle" ("userId","window",requests) VALUES (${userId},date_trunc('minute',now()),1)
 ON CONFLICT ("userId") DO UPDATE SET requests=CASE WHEN "BattleThrottle"."window"=excluded."window" THEN "BattleThrottle".requests+1 ELSE 1 END,"window"=excluded."window" RETURNING requests`;
  check(row.requests <= 100, 'Too many requests. Please wait a minute.');
}
async function reconcile(tx: Tx, userId: string, c: Command, id: string) {
  const rows = await tx.$queryRaw<
    { id: string }[]
  >`SELECT id FROM "BattleMatch" WHERE id=${id} AND EXISTS (SELECT 1 FROM "BattleParticipant" WHERE "matchId"=${id} AND "userId"=${userId}) FOR UPDATE`;
  check(rows.length);
  const match = await tx.battleMatch.findUniqueOrThrow({
    where: { id },
    include: { participants: true },
  });
  const now = new Date();
  const me = match.participants.find((p) => p.userId === userId);
  check(me);
  if (
    match.status === 'COMPLETED' ||
    match.status === 'CANCELLED' ||
    match.status === 'EXPIRED'
  )
    return;
  const cancel = async (expired: boolean) => {
    await tx.battleMatch.update({
      where: { id },
      data: { status: expired ? 'EXPIRED' : 'CANCELLED', completedAt: now },
    });
    await tx.battleParticipant.updateMany({
      where: { matchId: id },
      data: { activeUserId: null },
    });
  };
  if (
    !Array.isArray(match.paper) ||
    match.paper.length !== config.QUESTION_COUNT ||
    match.participants.length !== 2
  )
    return cancel(true);
  if (match.status === 'WAITING') {
    if (+now - +match.createdAt >= 120000) return cancel(true);
    if (c.kind === 'leave') return cancel(false);
    check(c.kind !== 'answer');
    if (c.kind === 'ready' && !me.hasJoined) {
      await tx.battleParticipant.update({
        where: { id: me.id },
        data: { hasJoined: true, joinedAt: now },
      });
      if (match.participants.every((p) => p.hasJoined || p.id === me.id)) {
        const startedAt = new Date(+now + 5000);
        await tx.battleMatch.update({
          where: { id, status: 'WAITING' },
          data: {
            status: 'IN_PROGRESS',
            startedAt,
            expiresAt: new Date(+startedAt + match.durationSeconds * 1000),
          },
        });
      }
    }
    return;
  }
  check(match.status === 'IN_PROGRESS' && match.startedAt && match.expiresAt);
  if (now >= match.expiresAt)
    return finalize(tx, id, match.participants, match.expiresAt, null);
  if (now < match.startedAt) {
    if (c.kind === 'leave') return cancel(false);
    check(c.kind !== 'answer');
    return;
  }
  if (c.kind === 'leave')
    return finalize(tx, id, match.participants, now, userId);
  if (c.kind === 'answer')
    await submitBattleAnswer(
      tx,
      me,
      match.paper as unknown as PaperQuestion[],
      c,
      now,
    );
  if (match.participants.every((p) => p.isFinished))
    await finalize(tx, id, match.participants, now, null);
}

async function detail(tx: Tx, userId: string, id: string) {
  const match = await tx.battleMatch.findFirstOrThrow({
    where: { id, participants: { some: { userId } } },
    include: {
      participants: { include: { user: { select: { username: true } } } },
      submissions: {
        where: { userId },
        select: { questionId: true, selectedOption: true },
      },
    },
  });
  const done = match.status === 'COMPLETED';
  const phase =
    match.status === 'IN_PROGRESS' &&
    match.startedAt &&
    match.startedAt.getTime() > Date.now()
      ? 'COUNTDOWN'
      : match.status;
  const paper = (match.paper ?? []) as unknown as PaperQuestion[];
  return {
    id,
    phase,
    subject: match.subject,
    starts: match.startedAt?.getTime(),
    ends: match.expiresAt?.getTime(),
    completed: match.completedAt?.getTime(),
    forfeit: !!match.forfeitedBy,
    players: match.participants.map((p) => ({
      me: p.userId === userId,
      name: p.user.username,
      ready: p.hasJoined,
      answered: p.totalAnswered,
      ...(done
        ? {
            result: {
              winner: p.userId === match.winnerId,
              correct: p.correctAnswers,
              score: p.score,
              xp: p.xpAwarded,
              rating: p.ratingChange,
            },
          }
        : { result: null }),
    })),
    questions: done
      ? paper.map(mask)
      : phase === 'IN_PROGRESS'
        ? paper.map((q, index) => ({
            ...mask(q),
            id: id + '.' + index,
            options: q.options.map((o) => ({
              ...o,
              id: id + '.' + index + '.' + o.label,
            })),
          }))
        : [],
    answers: done
      ? match.submissions
      : match.submissions.map((s) => ({
          ...s,
          questionId: id + '.' + match.questionIds.indexOf(s.questionId),
        })),
    review: done
      ? paper.map((q) => ({ key: q.correctOption, explanation: q.explanation }))
      : null,
  };
}

export async function battle(userId: string, c: Command) {
  validate(c);
  return prisma.$transaction(
    async (tx) => {
      if (!['sync', 'review', 'leave', 'ready', 'answer'].includes(c.kind))
        await matchmake(tx, userId, c);
      const current = await tx.battleParticipant.findUnique({
        where: { activeUserId: userId },
        select: { matchId: true },
      });
      const target =
        c.kind === 'answer' || c.kind === 'ready' || c.kind === 'leave'
          ? c.id
          : current?.matchId;
      if (target) await reconcile(tx, userId, c, target);
      const now = new Date();
      const matchId = current?.matchId ?? (c.kind === 'review' ? c.id : target);
      const match = matchId ? await detail(tx, userId, matchId) : null;
      const inGame =
        match?.phase === 'IN_PROGRESS' ||
        match?.phase === 'WAITING' ||
        match?.phase === 'COUNTDOWN';
      const queue = inGame
        ? null
        : await tx.battleQueueEntry.findFirst({
            where: {
              userId,
              status: 'WAITING',
              createdAt: {
                gt: new Date(+now - config.QUEUE_TIMEOUT_SECONDS * 1000),
              },
            },
            select: { id: true, subject: true, createdAt: true },
          });
      const invites = inGame
        ? []
        : await tx.battleInvite.findMany({
            where: {
              OR: [{ senderId: userId }, { receiverId: userId }],
              status: 'PENDING',
              expiresAt: { gt: now },
            },
            include: {
              sender: { select: { username: true } },
              receiver: { select: { username: true } },
            },
            take: 30,
          });
      const history = inGame
        ? []
        : await tx.battleMatch.findMany({
            where: { participants: { some: { userId } }, status: 'COMPLETED' },
            orderBy: { completedAt: 'desc' },
            take: 20,
            select: {
              id: true,
              completedAt: true,
              winnerId: true,
              participants: {
                where: { userId: { not: userId } },
                select: { user: { select: { username: true } } },
              },
            },
          });
      return {
        now: Date.now(),
        match,
        queue: queue && {
          id: queue.id,
          subject: queue.subject,
          until: +queue.createdAt + config.QUEUE_TIMEOUT_SECONDS * 1000,
        },
        invites: invites.map((i) => ({
          id: i.id,
          subject: i.subject,
          outgoing: i.senderId === userId,
          name: i.senderId === userId ? i.receiver.username : i.sender.username,
          until: +i.expiresAt,
        })),
        history: history.map((m) => ({
          id: m.id,
          name: m.participants[0]?.user.username ?? 'Former player',
          date: m.completedAt?.toISOString(),
          result: !m.winnerId ? 'Draw' : m.winnerId === userId ? 'Won' : 'Lost',
        })),
      };
    },
    { timeout: 10000 },
  );
}
export type BattleState = Awaited<ReturnType<typeof battle>>;
