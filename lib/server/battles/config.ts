import 'server-only';

export const BATTLE_CONFIG = {
  DURATION_SECONDS: 300, // 5 minutes authoritative deadline
  QUESTION_COUNT: 10,
  POINTS_PER_CORRECT: 10,
  MAX_SCORE: 100,
  INVITE_EXPIRATION_SECONDS: 300,
  QUEUE_TIMEOUT_SECONDS: 60,

  // Competitive PvP Rating changes
  RATING: {
    INITIAL: 1000,
    MINIMUM: 100,
    WIN: 25,
    LOSS: -15,
    DRAW: 5,
  },

  // Crackrr XP rewards (separate from battle score and rating)
  XP: {
    WIN: 50,
    LOSS: 15, // Participation effort token
    DRAW: 30,
  },
} as const;
