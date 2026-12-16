import '../tests/test-helper';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/server/db';
import { battle, throttle } from '../lib/server/battles/lifecycle';
import type { Command } from '../lib/server/battles/types';

async function run(n: number) {
  const ids = Array.from({ length: n }, () => randomUUID().replaceAll('-', ''));
  const stats: Record<string, number[]> = {};
  const wave = async (name: string, command: (i: number) => Command) =>
    Promise.all(
      ids.map(async (userId, i) => {
        const start = performance.now();
        await throttle(userId);
        const data = await battle(userId, command(i));
        (stats[name] ??= []).push(performance.now() - start);
        return data;
      }),
    );
  await prisma.userProfile.createMany({
    data: ids.map((id) => ({
      id,
      username: id,
      clerkId: id,
      email: id + '@example.test',
      name: id,
      grade: '12',
      school: 'QA',
      stream: 'PCM',
      onboardingCompleted: true,
    })),
  });
  try {
    await wave('queue', () => ({ kind: 'queue', subject: 'CHEMISTRY' }));
    const states = await wave('sync', () => ({ kind: 'sync' }));
    const matches = states.map((s) => s.match!.id);
    assert.equal(new Set(matches).size, n / 2);
    await wave('ready', (i) => ({ kind: 'ready', id: matches[i] }));
    await prisma.battleMatch.updateMany({
      where: { id: { in: matches } },
      data: { startedAt: new Date(Date.now() - 1000) },
    });
    for (let q = 0; q < 10; q++) {
      await wave(q === 9 ? 'finish' : 'answer', (i) => ({
        kind: 'answer',
        id: matches[i],
        questionId: matches[i] + '.' + q,
        option: 'A',
      }));
    }
    await wave('review', (i) => ({ kind: 'review', id: matches[i] }));
    const awards = await prisma.xPTransaction.count({
      where: { userId: { in: ids } },
    });
    assert.equal(awards, n);
    assert.equal(
      await prisma.quizAnswer.count({ where: { userId: { in: ids } } }),
      10 * n,
    );
    const connections = await prisma.$queryRaw<
      { count: number }[]
    >`SELECT count(*)::int FROM pg_stat_activity WHERE datname=current_database()`;
    console.log({
      players: n,
      matches: new Set(matches).size,
      awards,
      connections: connections[0].count,
      p95ms: Object.fromEntries(
        Object.entries(stats).map(([k, a]) => [
          k,
          Math.round(a.sort((a, b) => a - b)[Math.ceil(a.length * 0.95) - 1]),
        ]),
      ),
    });
  } finally {
    await prisma.battleMatch.deleteMany({
      where: {
        participants: {
          every: { userId: { in: ids } },
          some: { userId: { in: ids } },
        },
      },
    });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
  }
}
async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(
    ['127.0.0.1', 'localhost'].includes(url.hostname) &&
      url.pathname.endsWith('_test') &&
      process.env.ISOLATED_LOAD === 'true',
  );
  assert.equal(
    await prisma.battleQueueEntry.count(),
    0,
    'Use an isolated idle database',
  );
  for (const n of [2, 8, 16]) await run(n);
}
main().finally(() => prisma.$disconnect());
