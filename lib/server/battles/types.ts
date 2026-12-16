import type { OptionLabel, Prisma, QuestionSubject } from '@prisma/client';
import type { ClientSafeQuestion } from '../questions/service';
export type Tx = Prisma.TransactionClient;
export type PaperQuestion = ClientSafeQuestion & {
  correctOption: OptionLabel;
  explanation: string | null;
};
export type Command =
  | { kind: 'sync' }
  | { kind: 'queue'; subject: QuestionSubject | null }
  | { kind: 'invite'; username: string; subject: QuestionSubject | null }
  | {
      kind:
        | 'accept'
        | 'decline'
        | 'withdraw'
        | 'cancelQueue'
        | 'ready'
        | 'leave'
        | 'review';
      id: string;
    }
  | { kind: 'answer'; id: string; questionId: string; option: OptionLabel };
export class BattleError extends Error {}
export function check(
  valid: unknown,
  message = 'This action is no longer available.',
): asserts valid {
  if (!valid) throw new BattleError(message);
}
export function validate(c: Command) {
  check(
    c &&
      typeof c === 'object' &&
      [
        'sync',
        'queue',
        'invite',
        'accept',
        'decline',
        'withdraw',
        'cancelQueue',
        'ready',
        'leave',
        'review',
        'answer',
      ].includes(c.kind),
  );
  const id = (v: unknown) =>
    typeof v === 'string' && v.length > 0 && v.length <= 255;
  if (c.kind === 'queue' || c.kind === 'invite') {
    check(
      c.subject === null ||
        ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'].includes(c.subject),
    );
    if (c.kind === 'invite')
      check(
        typeof c.username === 'string' && /^[a-z0-9_]{3,255}$/.test(c.username),
        'Enter an exact username.',
      );
  } else if (c.kind !== 'sync') check(id(c.id));
  if (c.kind === 'answer')
    check(id(c.questionId) && ['A', 'B', 'C', 'D'].includes(c.option));
}
