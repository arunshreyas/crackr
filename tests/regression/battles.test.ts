import { setMockAuthUser } from '../test-helper';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../lib/server/db';
import { battle } from '../../lib/server/battles/lifecycle';
import { GET as coverage } from '../../app/api/coverage/route';
import { getUserConceptAttempts } from '../../lib/server/concepts/attempts';
import { checkAndClaimDailyLoginReward } from '../../lib/server/gamification/service';
import { getProfileData } from '../../lib/server/profile/service';
import { getDashboardData } from '../../lib/services/dashboard';
import { battleAction } from '../../app/actions/battles';
import type { Command, PaperQuestion } from '../../lib/server/battles/types';

test('server flag and identity gate', async () => {
  const previous = process.env.PVP_ENABLED;
  try {
    process.env.PVP_ENABLED = 'false';
    assert.equal((await battleAction({ kind: 'sync' })).success, false);
    process.env.PVP_ENABLED = 'true';
    setMockAuthUser(null);
    assert.equal((await battleAction({ kind: 'sync' })).success, false);
  } finally {
    if (previous === undefined) delete process.env.PVP_ENABLED;
    else process.env.PVP_ENABLED = previous;
  }
});
test('isolated battle lifecycle, races, authorization and settlement', async (t) => {
  const url = new URL(process.env.DATABASE_URL!);
  if (
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    !url.pathname.endsWith('_test')
  )
    return t.skip('Requires isolated local *_test database');
  const ids = Array.from({ length: 3 }, () => randomUUID().replaceAll('-', ''));
  const [a, b, x] = ids;
  await prisma.userProfile.createMany({
    data: ids.map((id) => ({
      id,
      clerkId: id,
      username: id,
      name: id,
      email: id + '@example.test',
      school: 'QA',
      stream: 'PCM',
      grade: '12',
      onboardingCompleted: true,
    })),
  });
  try {
    setMockAuthUser(null);
    assert.equal((await coverage()).status, 401);
    setMockAuthUser(a);
    const empty = await (await coverage()).json();
    assert.equal(empty.coverage.questionsAnswered, 0);
    assert.equal(empty.coverage.dailyGoalProgress.completedToday, 0);
    assert.equal(empty.coverage.activeDrill, null);
    const queue = { kind: 'queue', subject: 'PHYSICS' } as const;
    const sync = { kind: 'sync' } as const;
    await Promise.all([a, b, a, b].map((u) => battle(u, queue)));
    const lobby = (await battle(a, sync)).match!;
    const id = lobby.id;
    assert.equal(lobby.questions.length, 0);
    assert.equal((await battle(b, sync)).match?.id, id);
    assert.equal(
      await prisma.battleParticipant.count({ where: { userId: { in: ids } } }),
      2,
    );
    await assert.rejects(battle(x, { kind: 'review', id }));
    await assert.rejects(battle(x, { kind: 'ready', id }));
    await Promise.all([a, b, b].map((u) => battle(u, { kind: 'ready', id })));
    const countdown = (await battle(a, sync)).match!;
    assert.equal(countdown.phase, 'COUNTDOWN');
    assert.equal(countdown.starts, (await battle(b, sync)).match?.starts);
    const paper = (
      await prisma.battleMatch.findUniqueOrThrow({ where: { id } })
    ).paper as unknown as PaperQuestion[];
    const answer = (i: number): Command => ({
      kind: 'answer',
      id,
      questionId: id + '.' + i,
      option: paper[i].correctOption,
    });
    await assert.rejects(battle(a, answer(0)));
    await prisma.battleMatch.update({
      where: { id },
      data: { startedAt: new Date(Date.now() - 1000) },
    });
    const active = (await battle(a, sync)).match!;
    assert.deepEqual(
      active.questions,
      (await battle(b, sync)).match?.questions,
    );
    assert.equal(new Set(active.questions.map((q) => q.id)).size, 10);
    assert.doesNotMatch(
      JSON.stringify(active),
      /correctOption|explanation|isCorrect/,
    );
    await assert.rejects(battle(x, answer(0)));
    await assert.rejects(
      battle(a, { ...answer(0), questionId: 'other' } as Command),
    );
    await Promise.all(
      [a, a, b, b].map((u) =>
        battle(u, {
          ...answer(0),
          score: 1000,
          submittedAt: 0,
        } as unknown as Command),
      ),
    );
    assert.equal((await battle(a, sync)).match!.answers.length, 1);
    for (let i = 1; i < 10; i++)
      await Promise.all([a, b].map((u) => battle(u, answer(i))));
    await Promise.all(
      [a, b, a, b].map((u) => battle(u, { kind: 'review', id })),
    );
    const result = (await battle(b, { kind: 'review', id })).match!;
    assert.equal(result.phase, 'COMPLETED');
    assert.ok(
      result.players.every(
        (p) => p.result?.score === 100 && p.result.xp === 30,
      ),
    );
    assert.equal(
      await prisma.xPTransaction.count({ where: { sessionId: id } }),
      2,
    );
    assert.equal(
      await prisma.quizAnswer.count({ where: { userId: { in: ids } } }),
      20,
    );
    assert.equal(
      await prisma.quizSession.count({
        where: { userId: { in: ids }, status: 'COMPLETED' },
      }),
      2,
    );
    assert.ok(
      !active.questions.some((q) => paper.some((raw) => raw.id === q.id)),
    );
    const progress = await (await coverage()).json();
    assert.equal(progress.coverage.questionsAnswered, 10);
    assert.equal(progress.coverage.accuracyPercent, 100);
    assert.equal(
      (await getUserConceptAttempts(a)).reduce(
        (n, g) => n + g.totalAttempts,
        0,
      ),
      10,
    );
    const claims = await Promise.all(
      [1, 2, 3].map(() => checkAndClaimDailyLoginReward(a)),
    );
    assert.equal(claims.filter((c) => c.newlyClaimed).length, 1);
    await getProfileData(a);
    await getDashboardData(a);
    assert.equal(
      (await prisma.userProfile.findUniqueOrThrow({ where: { id: a } })).xp,
      30 + claims[0].rewardXp,
    );
    const sent = await battle(a, {
      kind: 'invite',
      username: b,
      subject: null,
    });
    const accept = { kind: 'accept', id: sent.invites[0].id } as const;
    await assert.rejects(battle(x, accept));
    const [one, two] = await Promise.all([
      battle(b, accept),
      battle(b, accept),
    ]);
    const friend = one.match!.id;
    assert.equal(friend, two.match!.id);
    await Promise.all(
      [a, b].map((u) => battle(u, { kind: 'ready', id: friend })),
    );
    await prisma.battleMatch.update({
      where: { id: friend },
      data: {
        startedAt: new Date(Date.now() - 301000),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    await Promise.all([
      battle(a, { ...answer(0), id: friend } as Command),
      battle(b, sync),
    ]);
    assert.equal(
      await prisma.battleSubmission.count({ where: { matchId: friend } }),
      0,
    );
    assert.equal(
      await prisma.xPTransaction.count({ where: { sessionId: friend } }),
      0,
    );
    assert.equal(
      await prisma.quizAnswer.count({ where: { userId: { in: ids } } }),
      20,
    );
    const waiting = (await battle(a, queue)).queue!;
    await battle(x, { kind: 'cancelQueue', id: waiting.id });
    assert.equal((await battle(a, sync)).queue?.id, waiting.id);
    assert.equal(
      (await battle(a, { kind: 'cancelQueue', id: waiting.id })).queue,
      null,
    );
    const challenge = { kind: 'invite', username: b, subject: null } as const;
    const declined = (await battle(a, challenge)).invites[0];
    assert.equal((await battle(a, challenge)).invites.length, 1);
    await battle(b, { kind: 'decline', id: declined.id });
    await assert.rejects(battle(b, { kind: 'accept', id: declined.id }));
    const withdrawn = (await battle(a, challenge)).invites[0];
    await battle(a, { kind: 'withdraw', id: withdrawn.id });
    await assert.rejects(battle(b, { kind: 'accept', id: withdrawn.id }));
    const stale = (
      await battle(a, { kind: 'invite', username: b, subject: null })
    ).invites[0];
    await prisma.battleInvite.update({
      where: { id: stale.id },
      data: { expiresAt: new Date(0) },
    });
    await assert.rejects(battle(b, { kind: 'accept', id: stale.id }));
    await assert.rejects(
      battle(a, { kind: 'invite', username: a, subject: null }),
    );
    await battle(a, queue);
    const room = (await battle(b, queue)).match!;
    await prisma.battleMatch.update({
      where: { id: room.id },
      data: { createdAt: new Date(Date.now() - 121000) },
    });
    assert.equal((await battle(b, sync)).match?.phase, 'EXPIRED');
    assert.equal((await battle(a, sync)).match, null);
    await battle(a, queue);
    const rematch = (await battle(b, queue)).match!;
    await Promise.all(
      [a, b].map((u) => battle(u, { kind: 'ready', id: rematch.id })),
    );
    await prisma.battleMatch.update({
      where: { id: rematch.id },
      data: { startedAt: new Date(Date.now() - 1000) },
    });
    for (let i = 0; i < 10; i++)
      await Promise.all(
        [a, b].map((u) =>
          battle(u, {
            kind: 'answer',
            id: rematch.id,
            questionId: rematch.id + '.' + i,
            option: 'A',
          }),
        ),
      );
    assert.equal(
      await prisma.xPTransaction.count({ where: { sessionId: rematch.id } }),
      0,
    );
    assert.equal(
      await prisma.quizAnswer.count({ where: { userId: { in: ids } } }),
      40,
    );
  } finally {
    setMockAuthUser(null);
    await prisma.battleMatch.deleteMany({
      where: { participants: { some: { userId: { in: ids } } } },
    });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
  }
});
