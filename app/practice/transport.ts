export function practiceTransportFailure(error: unknown) {
  console.warn({ event: 'practice_transport_failed', type: error instanceof Error ? error.name : 'unknown' });
  return { success: false as const, data: undefined, error: 'Connection interrupted. Check your connection and retry.' };
}
