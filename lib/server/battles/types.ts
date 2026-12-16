import 'server-only';
import {
  MatchStatus,
  MatchMode,
  InviteStatus,
  QueueStatus,
  QuestionSubject,
  OptionLabel,
} from '@prisma/client';
import { ClientSafeQuestion } from '@/lib/server/questions/service';

export {
  MatchStatus,
  MatchMode,
  InviteStatus,
  QueueStatus,
  QuestionSubject,
  OptionLabel,
};

export interface BattleParticipantSummary {
  id: string;
  userId: string;
  name: string;
  username: string;
  role: string;
  hasJoined: boolean;
  currentQuestionIndex: number;
  score: number;
  correctAnswers: number;
  totalAnswered: number;
  isFinished: boolean;
  finishedAt: string | null;
  rating: number;
  ratingChange: number;
  xpAwarded: number;
}

export interface BattleSubmissionRecord {
  questionId: string;
  selectedOption: OptionLabel;
  isCorrect: boolean;
  timeTakenSeconds: number | null;
  submittedAt: string;
}

export interface QuestionResultBreakdown {
  questionId: string;
  text: string;
  chapter: string;
  subject: QuestionSubject;
  options: {
    id: string;
    label: OptionLabel;
    text: string;
    position: number;
  }[];
  selectedOption: OptionLabel | null;
  opponentSelectedOption?: OptionLabel | null;
  correctOption: OptionLabel;
  isCorrect: boolean;
  explanation: string | null;
}

export interface BattleResults {
  matchId: string;
  winnerId: string | null;
  isDraw: boolean;
  isWinner: boolean;
  isLoser: boolean;
  myScore: number;
  opponentScore: number;
  myCorrect: number;
  opponentCorrect: number;
  myTotalAnswered: number;
  opponentTotalAnswered: number;
  myTimeSeconds: number;
  opponentTimeSeconds: number;
  myRatingChange: number;
  myNewRating: number;
  myXpAwarded: number;
  breakdown: QuestionResultBreakdown[];
}

export interface BattleMatchDetail {
  id: string;
  status: MatchStatus;
  mode: MatchMode;
  subject: QuestionSubject | null;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  winnerId: string | null;
  isDraw: boolean;
  me: BattleParticipantSummary;
  opponent: BattleParticipantSummary | null;
  questions: ClientSafeQuestion[];
  mySubmissions: Record<string, BattleSubmissionRecord>;
  results: BattleResults | null;
}

export interface BattleSubmitAnswerResult {
  matchId: string;
  questionId: string;
  selectedOption: OptionLabel;
  isCorrect: boolean;
  currentScore: number;
  totalAnswered: number;
  currentQuestionIndex: number;
  isFinished: boolean;
  isMatchCompleted: boolean;
  results?: BattleResults | null;
}

export interface FriendInviteSummary {
  id: string;
  matchId: string | null;
  sender: {
    id: string;
    name: string;
    username: string;
    battleRating: number;
  };
  receiver: {
    id: string;
    name: string;
    username: string;
    battleRating: number;
  };
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface UserSearchResult {
  id: string;
  name: string;
  username: string;
  grade: string;
  stream: string;
  battleRating: number;
  battlesWon: number;
}
