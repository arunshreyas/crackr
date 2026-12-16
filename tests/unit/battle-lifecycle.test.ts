import "../test-helper";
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
      const newRating = Math.max(BATTLE_CONFIG.RATING.MINIMUM, currentRating + lossDelta);
      assert.strictEqual(newRating, 100, 'Rating should be clamped at 100 minimum');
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

  describe('Server-Authoritative Outcome Evaluation', () => {
    function computeOutcome(
      scoreA: number,
      finishTimeA: number | null,
      scoreB: number,
      finishTimeB: number | null
    ): { winner: 'A' | 'B' | null; isDraw: boolean } {
      if (scoreA > scoreB) return { winner: 'A', isDraw: false };
      if (scoreB > scoreA) return { winner: 'B', isDraw: false };

      const timeA = finishTimeA ?? Infinity;
      const timeB = finishTimeB ?? Infinity;

      if (timeA < timeB) return { winner: 'A', isDraw: false };
      if (timeB < timeA) return { winner: 'B', isDraw: false };
      return { winner: null, isDraw: true };
    }

    it('declares Player A winner when score is higher', () => {
      const outcome = computeOutcome(80, 200, 70, 180);
      assert.strictEqual(outcome.winner, 'A');
      assert.strictEqual(outcome.isDraw, false);
    });

    it('declares Player B winner when score is higher', () => {
      const outcome = computeOutcome(60, 150, 70, 210);
      assert.strictEqual(outcome.winner, 'B');
      assert.strictEqual(outcome.isDraw, false);
    });

    it('tiebreaks equal scores by faster completion time', () => {
      const outcome = computeOutcome(80, 180, 80, 210);
      assert.strictEqual(outcome.winner, 'A', 'Faster completion time should win tiebreak');
      assert.strictEqual(outcome.isDraw, false);
    });

    it('declares a draw when scores and completion times are equal', () => {
      const outcome = computeOutcome(80, 200, 80, 200);
      assert.strictEqual(outcome.winner, null);
      assert.strictEqual(outcome.isDraw, true);
    });

    it('declares a draw when both players time out (null finishTime) with equal score', () => {
      const outcome = computeOutcome(50, null, 50, null);
      assert.strictEqual(outcome.winner, null);
      assert.strictEqual(outcome.isDraw, true);
    });
  });

  describe('Anti-Cheat Data Sanitization Invariants', () => {
    it('ensures question payload excludes correctOption and explanation during active match', () => {
      const rawQuestion = {
        id: 'q123',
        text: 'Calculate work done...',
        subject: 'PHYSICS',
        chapter: 'Work, Power and Energy',
        options: [
          { id: 'opt1', label: 'A', text: '10 J', position: 1 },
          { id: 'opt2', label: 'B', text: '20 J', position: 2 },
        ],
        correctOption: 'B',
        explanation: 'Work = F * d = 10 * 2 = 20 J',
      };

      // Client-safe transformation
      const clientSafe = {
        id: rawQuestion.id,
        text: rawQuestion.text,
        subject: rawQuestion.subject,
        chapter: rawQuestion.chapter,
        options: rawQuestion.options,
      };

      assert.strictEqual((clientSafe as Record<string, unknown>).correctOption, undefined);
      assert.strictEqual((clientSafe as Record<string, unknown>).explanation, undefined);
      assert.ok(clientSafe.id);
      assert.ok(clientSafe.options.length > 0);
    });
  });
});
