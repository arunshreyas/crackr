-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('PENDING', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "MatchMode" AS ENUM ('FRIEND', 'RANDOM');

-- CreateEnum
CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "QueueStatus" AS ENUM ('WAITING', 'MATCHED', 'CANCELLED', 'TIMEOUT');

-- DropIndex
DROP INDEX "UserAchievement_achievementId_idx";

-- AlterTable
ALTER TABLE "QuizSession" ALTER COLUMN "questionIds" DROP DEFAULT;

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "battleRating" INTEGER NOT NULL DEFAULT 1000,
ADD COLUMN     "battlesLost" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "battlesPlayed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "battlesTied" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "battlesWon" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "BattleMatch" (
    "id" TEXT NOT NULL,
    "status" "MatchStatus" NOT NULL DEFAULT 'PENDING',
    "mode" "MatchMode" NOT NULL DEFAULT 'FRIEND',
    "subject" "QuestionSubject",
    "questionIds" TEXT[],
    "durationSeconds" INTEGER NOT NULL DEFAULT 300,
    "startedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "winnerId" TEXT,
    "isDraw" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BattleMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleParticipant" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" VARCHAR(50) NOT NULL DEFAULT 'PLAYER',
    "hasJoined" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3),
    "currentQuestionIndex" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL DEFAULT 0,
    "correctAnswers" INTEGER NOT NULL DEFAULT 0,
    "totalAnswered" INTEGER NOT NULL DEFAULT 0,
    "isFinished" BOOLEAN NOT NULL DEFAULT false,
    "finishedAt" TIMESTAMP(3),
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ratingChange" INTEGER NOT NULL DEFAULT 0,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BattleParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleSubmission" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "questionIndex" INTEGER NOT NULL,
    "selectedOption" "OptionLabel" NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "timeTakenSeconds" INTEGER,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BattleSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleInvite" (
    "id" TEXT NOT NULL,
    "matchId" TEXT,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BattleInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleQueueEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" "QuestionSubject",
    "rating" INTEGER NOT NULL DEFAULT 1000,
    "status" "QueueStatus" NOT NULL DEFAULT 'WAITING',
    "matchedMatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BattleQueueEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BattleMatch_status_idx" ON "BattleMatch"("status");

-- CreateIndex
CREATE INDEX "BattleMatch_createdAt_idx" ON "BattleMatch"("createdAt");

-- CreateIndex
CREATE INDEX "BattleParticipant_userId_idx" ON "BattleParticipant"("userId");

-- CreateIndex
CREATE INDEX "BattleParticipant_matchId_idx" ON "BattleParticipant"("matchId");

-- CreateIndex
CREATE UNIQUE INDEX "BattleParticipant_matchId_userId_key" ON "BattleParticipant"("matchId", "userId");

-- CreateIndex
CREATE INDEX "BattleSubmission_matchId_idx" ON "BattleSubmission"("matchId");

-- CreateIndex
CREATE INDEX "BattleSubmission_userId_idx" ON "BattleSubmission"("userId");

-- CreateIndex
CREATE INDEX "BattleSubmission_questionId_idx" ON "BattleSubmission"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "BattleSubmission_matchId_userId_questionId_key" ON "BattleSubmission"("matchId", "userId", "questionId");

-- CreateIndex
CREATE INDEX "BattleInvite_senderId_status_idx" ON "BattleInvite"("senderId", "status");

-- CreateIndex
CREATE INDEX "BattleInvite_receiverId_status_idx" ON "BattleInvite"("receiverId", "status");

-- CreateIndex
CREATE INDEX "BattleInvite_matchId_idx" ON "BattleInvite"("matchId");

-- CreateIndex
CREATE INDEX "BattleInvite_status_expiresAt_idx" ON "BattleInvite"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "BattleQueueEntry_userId_key" ON "BattleQueueEntry"("userId");

-- CreateIndex
CREATE INDEX "BattleQueueEntry_status_createdAt_idx" ON "BattleQueueEntry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BattleQueueEntry_subject_idx" ON "BattleQueueEntry"("subject");

-- AddForeignKey
ALTER TABLE "BattleParticipant" ADD CONSTRAINT "BattleParticipant_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "BattleMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleParticipant" ADD CONSTRAINT "BattleParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleSubmission" ADD CONSTRAINT "BattleSubmission_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "BattleMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleSubmission" ADD CONSTRAINT "BattleSubmission_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "BattleParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleSubmission" ADD CONSTRAINT "BattleSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleSubmission" ADD CONSTRAINT "BattleSubmission_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleInvite" ADD CONSTRAINT "BattleInvite_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "BattleMatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleInvite" ADD CONSTRAINT "BattleInvite_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleInvite" ADD CONSTRAINT "BattleInvite_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleQueueEntry" ADD CONSTRAINT "BattleQueueEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
