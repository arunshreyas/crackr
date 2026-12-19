import 'server-only';
import { randomUUID } from 'node:crypto';
import type { QuestionSubject } from '@prisma/client';
import { check, type Tx, type Command } from './types';
import { selectBattleQuestions } from './questions';
import { BATTLE_CONFIG as config } from './config';

export async function matchmake(tx: Tx, userId: string, c: Command) {
  // Serialize admission only. Gameplay takes an independent lock per match.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(731924)`;
  const now = new Date();
  const cutoff = new Date(+now - config.QUEUE_TIMEOUT_SECONDS * 1000);
  await tx.battleQueueEntry.deleteMany({
    where: { createdAt: { lte: cutoff } },
  });
  await tx.battleInvite.updateMany({
    where: { status: 'PENDING', expiresAt: { lte: now } },
    data: { status: 'EXPIRED' },
  });
  if (c.kind === 'cancelQueue') {
    await tx.battleQueueEntry.deleteMany({ where: { userId, id: c.id } });
    return;
  }
  if (c.kind === 'withdraw' || c.kind === 'decline') {
    await tx.battleInvite.updateMany({
      where: {
        id: c.id,
        status: 'PENDING',
        ...(c.kind === 'withdraw'
          ? { senderId: userId }
          : { receiverId: userId }),
      },
      data: { status: c.kind === 'withdraw' ? 'CANCELLED' : 'DECLINED' },
    });
    return;
  }
  async function pair(
    other: string,
    subject: QuestionSubject | null,
    invite?: string,
  ) {
    const ids = [userId, other];
    check(
      other !== userId &&
        !(await tx.battleParticipant.count({
          where: { activeUserId: { in: ids } },
        })),
      'One player is already in a battle.',
    );
    const paper = await selectBattleQuestions(tx, subject);
    const match = await tx.battleMatch.create({
      data: {
        mode: invite ? 'FRIEND' : 'RANDOM',
        status: 'WAITING',
        subject,
        paper: JSON.parse(JSON.stringify(paper)),
        questionIds: paper.map((q) => q.id),
        durationSeconds: config.DURATION_SECONDS,
        participants: {
          create: ids.map((userId, i) => ({
            userId,
            activeUserId: userId,
            role: i ? 'CREATOR' : 'CHALLENGER',
          })),
        },
      },
      select: { id: true },
    });
    if (invite)
      await tx.battleInvite.update({
        where: { id: invite, status: 'PENDING', receiverId: userId },
        data: { status: 'ACCEPTED', matchId: match.id },
      });
    await tx.battleInvite.updateMany({
      where: {
        status: 'PENDING',
        OR: [{ senderId: { in: ids } }, { receiverId: { in: ids } }],
      },
      data: { status: 'CANCELLED' },
    });
    await tx.battleQueueEntry.deleteMany({ where: { userId: { in: ids } } });
  }
  if (c.kind === 'accept') {
    const invite = await tx.battleInvite.findUnique({
      where: { id: c.id, receiverId: userId },
    });
    check(invite);
    if (invite.status === 'ACCEPTED') return;
    check(
      invite.status === 'PENDING' && invite.expiresAt > now,
      'Invitation expired or withdrawn.',
    );
    return pair(invite.senderId, invite.subject, invite.id);
  }
  if (
    await tx.battleParticipant.findUnique({ where: { activeUserId: userId } })
  )
    return;
  if (c.kind === 'invite') {
    const receiver = await tx.userProfile.findUnique({
      where: { username: c.username, onboardingCompleted: true },
      select: { id: true },
    });
    check(
      receiver && receiver.id !== userId,
      'Check your opponent’s username.',
    );
    const receiverId = receiver.id;
    const recent = await tx.battleInvite.findMany({
      where: { senderId: userId, createdAt: { gt: new Date(+now - 300000) } },
      select: { receiverId: true, status: true },
    });
    if (
      recent.some((i) => i.receiverId === receiverId && i.status === 'PENDING')
    )
      return;
    check(
      recent.length < 5,
      'Invitation limit reached. Try again in five minutes.',
    );
    await tx.battleInvite.create({
      data: {
        id: randomUUID(),
        senderId: userId,
        receiverId,
        subject: c.subject,
        expiresAt: new Date(+now + config.INVITE_EXPIRATION_SECONDS * 1000),
      },
    });
  }
  if (c.kind === 'queue') {
    if (await tx.battleQueueEntry.findUnique({ where: { userId } })) return;
    const { battleRating: rating } = await tx.userProfile.findUniqueOrThrow({
      where: { id: userId },
      select: { battleRating: true },
    });
    const pool = await tx.battleQueueEntry.findMany({
      where: { subject: c.subject, status: 'WAITING', userId: { not: userId } },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });
    const other = pool.sort(
      (a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating),
    )[0];
    if (other) return pair(other.userId, c.subject);
    await tx.battleQueueEntry.create({
      data: { userId, rating, subject: c.subject },
    });
  }
}
