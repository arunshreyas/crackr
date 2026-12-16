import '../test-helper';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {practiceTransportFailure} from '../../app/practice/transport';
import {toServerActionError} from '../../lib/server/db/resilience';
test('rejected requests settle without returning exception details', async () => {
  const error = new Error('sensitive internal error');
  const result = await Promise.reject(error).catch(practiceTransportFailure);
  assert.equal(result.success, false);
  assert.match(result.error, /retry/);
  assert.equal(toServerActionError(error, 'Try again').error, 'Try again');
});
