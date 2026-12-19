BEGIN;
ALTER TABLE "BattleMatch" ADD COLUMN "paper" JSONB, ADD COLUMN "forfeitedBy" TEXT;
ALTER TABLE "BattleInvite" ADD COLUMN "subject" "QuestionSubject";
ALTER TABLE "BattleParticipant" ADD COLUMN "activeUserId" TEXT;
UPDATE "BattleParticipant" p SET "activeUserId" = p."userId" FROM "BattleMatch" m
WHERE p."matchId" = m.id AND m.status IN ('PENDING','WAITING','IN_PROGRESS');
CREATE UNIQUE INDEX "BattleParticipant_activeUserId_key" ON "BattleParticipant"("activeUserId");
ALTER TABLE "BattleParticipant" ADD CONSTRAINT "active_owner" CHECK ("activeUserId" IS NULL OR "activeUserId" = "userId");
CREATE INDEX "BattleInvite_senderId_createdAt_idx" ON "BattleInvite"("senderId","createdAt");
CREATE TABLE "BattleThrottle" ("userId" TEXT PRIMARY KEY REFERENCES "UserProfile"(id) ON DELETE CASCADE, "window" TIMESTAMP(3) NOT NULL, "requests" INTEGER NOT NULL);
ALTER TABLE "BattleThrottle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BattleMatch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BattleParticipant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BattleSubmission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BattleInvite" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BattleQueueEntry" ENABLE ROW LEVEL SECURITY;
COMMIT;
