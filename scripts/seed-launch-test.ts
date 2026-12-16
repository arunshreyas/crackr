import '../tests/test-helper';
import { prisma } from '../lib/server/db';
import assert from 'node:assert/strict';

async function seed() {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
      url.pathname.endsWith('_test'),
  );
  assert.equal(
    await prisma.question.count(),
    0,
    'Seed only an empty, isolated test bank',
  );
  for (const subject of ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const) {
    for (let i = 1; i <= 20; i++) {
      const externalId = subject + i;
      await prisma.question.create({
        data: {
          externalId,
          contentHash: externalId,
          subject,
          chapter: 'Practice chapter',
          topic: 'Basics',
          difficulty: 'Easy',
          year: 2025,
          text: 'What is $' + i + ' + 1$?',
          correctOption: 'A',
          explanation: 'Add one to obtain ' + (i + 1),
          source: 'synthetic_test',
          options: {
            create: (['A', 'B', 'C', 'D'] as const).map((label, j) => ({
              label,
              position: j + 1,
              text: String(i + 1 + j),
            })),
          },
        },
      });
    }
  }
}
seed().finally(() => prisma.$disconnect());
