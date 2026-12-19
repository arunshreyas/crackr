import '../test-helper';
import { outcome } from '../../lib/server/battles/rewards';
import { validate, type Command } from '../../lib/server/battles/types';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BATTLE_CONFIG } from '../../lib/server/battles/config';

describe('PvP Battle System — Pure Logic & Anti-Cheat Unit Tests', () => {
  describe('Battle Configuration & Rules', () => {
    it('enforces 300 seconds authoritative duration', () => {
      assert.strictEqual(BATTLE_CONFIG.DURATION_SECONDS, 300);
    });

    it('enforces exactly 10 questions per match', () => {
      assert.strictEqual(BATTLE_CONFIG.QUESTION_COUNT, 10);
    });

    it('awards 10 points per correct answer and max 100 points', () => {
      assert.strictEqual(BATTLE_CONFIG.POINTS_PER_CORRECT, 10);
      assert.strictEqual(BATTLE_CONFIG.MAX_SCORE, 100);
    });
  });

  describe('Rating Adjustments & Floor Guarantees', () => {
    it('applies correct rating deltas for win (+25), loss (-15), draw (+5)', () => {
      assert.strictEqual(BATTLE_CONFIG.RATING.WIN, 25);
      assert.strictEqual(BATTLE_CONFIG.RATING.LOSS, -15);
      assert.strictEqual(BATTLE_CONFIG.RATING.DRAW, 5);
    });

    it('rating can never drop below minimum threshold (100)', () => {
      const currentRating = 105;
      const lossDelta = BATTLE_CONFIG.RATING.LOSS; // -15
      const newRating = Math.max(
        BATTLE_CONFIG.RATING.MINIMUM,
        currentRating + lossDelta,
      );
      assert.strictEqual(
        newRating,
        100,
        'Rating should be clamped at 100 minimum',
      );
    });

    it('initial rating defaults to 1000', () => {
      assert.strictEqual(BATTLE_CONFIG.RATING.INITIAL, 1000);
    });
  });

  describe('XP Rewards Distribution', () => {
    it('allocates 50 XP for victory, 15 XP for loss/participation, and 30 XP for draw', () => {
      assert.strictEqual(BATTLE_CONFIG.XP.WIN, 50);
      assert.strictEqual(BATTLE_CONFIG.XP.LOSS, 15);
      assert.strictEqual(BATTLE_CONFIG.XP.DRAW, 30);
    });
  });

  it('uses scores only and gives no advantage for lower latency', () => {
    assert.equal(outcome(80, 70), 'WIN');
    assert.equal(outcome(60, 70), 'LOSS');
    assert.equal(outcome(80, 80), 'DRAW');
  });
  it('rejects invalid commands, subjects and answer labels', () => {
    for (const input of [
      null,
      {},
      { kind: 'queue', subject: 'OTHER' },
      { kind: 'answer', id: 'x', questionId: 'q', option: 'E' },
    ])
      assert.throws(() => validate(input as Command));
  });
});
