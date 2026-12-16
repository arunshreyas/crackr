export function transportFailure(error: unknown) {
  console.warn({ event: 'action_transport_failed', type: error instanceof Error ? error.name : 'unknown' });
  return { success: false as const, data: undefined, error: 'Connection interrupted. Check your connection and retry.' };
}
