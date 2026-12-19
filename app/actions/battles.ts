'use server';
import { requireAuthenticatedUser } from '@/lib/server/auth';
import { battle, throttle } from '@/lib/server/battles/lifecycle';
import { BattleError, type Command } from '@/lib/server/battles/types';
import { toServerActionError } from '@/lib/server/db/resilience';

export async function battleAction(command: Command) {
  if (process.env.PVP_ENABLED !== 'true')
    return {
      success: false as const,
      error: 'Battles are currently unavailable.',
    };
  try {
    const { profile } = await requireAuthenticatedUser();
    await throttle(profile.id);
    return { success: true as const, data: await battle(profile.id, command) };
  } catch (error) {
    if (error instanceof BattleError)
      return { success: false as const, error: error.message };
    const requestId = crypto.randomUUID();
    console.error({
      event: 'battle_failed',
      requestId,
      route: '/battles',
      version: process.env.VERCEL_GIT_COMMIT_SHA,
      type: error instanceof Error ? error.name : 'unknown',
      operation:
        typeof command?.kind === 'string' &&
        /^(sync|answer|queue|invite|ready|accept|leave|review)$/.test(
          command.kind,
        )
          ? command.kind
          : 'other',
    });
    return toServerActionError(
      error,
      'Could not update the battle. Retry with reference ' + requestId,
    );
  }
}
