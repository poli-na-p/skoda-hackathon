-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PILOT', 'HR');

-- CreateEnum
CREATE TYPE "MissionKind" AS ENUM ('MAIN', 'SIDE');

-- CreateEnum
CREATE TYPE "MissionType" AS ENUM ('QUIZ', 'SCENARIO', 'CHECKLIST', 'FIND', 'REFLECTION');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DocStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CarPart" AS ENUM ('CHASSIS', 'ENGINE', 'SUSPENSION', 'BODY', 'INTERIOR', 'ELECTRONICS', 'FINISH');

-- CreateEnum
CREATE TYPE "ItemCategory" AS ENUM ('PAINT', 'WHEELS', 'RIMS', 'SPOILER', 'DECALS', 'INTERIOR', 'LIGHTS', 'EXHAUST', 'LICENSE_PLATE', 'TRAIL');

-- CreateEnum
CREATE TYPE "Rarity" AS ENUM ('COMMON', 'RARE', 'EPIC', 'LEGENDARY');

-- CreateEnum
CREATE TYPE "ChallengeType" AS ENUM ('WEEKLY', 'SEASONAL');

-- CreateEnum
CREATE TYPE "ReminderSource" AS ENUM ('HR_DOCUMENT', 'OWN');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT,
    "ssoSubject" TEXT,
    "role" "Role" NOT NULL,
    "locale" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "setupDone" BOOLEAN NOT NULL DEFAULT false,
    "preferredName" TEXT NOT NULL DEFAULT '',
    "department" TEXT,
    "roleTag" TEXT,
    "interests" TEXT[],
    "weeklyBudgetMin" INTEGER NOT NULL DEFAULT 120,
    "carName" TEXT,
    "helmet" JSONB NOT NULL DEFAULT '{}',
    "loadout" JSONB NOT NULL DEFAULT '{}',
    "journeyId" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hireDate" TIMESTAMP(3),
    "xp" INTEGER NOT NULL DEFAULT 0,
    "parts" INTEGER NOT NULL DEFAULT 0,
    "pityCounter" INTEGER NOT NULL DEFAULT 0,
    "streakWeeks" INTEGER NOT NULL DEFAULT 0,
    "streakFreezes" INTEGER NOT NULL DEFAULT 1,
    "lastActiveWeek" TEXT,
    "graduatedAt" TIMESTAMP(3),
    "publicPilotId" TEXT NOT NULL,

    CONSTRAINT "PilotProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicPilot" (
    "id" TEXT NOT NULL,
    "callsign" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "progressPct" INTEGER NOT NULL DEFAULT 0,
    "modelKey" TEXT NOT NULL,
    "carClass" INTEGER NOT NULL DEFAULT 1,
    "loadout" JSONB NOT NULL DEFAULT '{}',
    "stats" JSONB NOT NULL DEFAULT '{}',
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicPilot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Journey" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameCs" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL DEFAULT 180,
    "roleOverrides" JSONB NOT NULL DEFAULT '{}',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Journey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JourneyItem" (
    "id" TEXT NOT NULL,
    "journeyId" TEXT NOT NULL,
    "slotKey" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "JourneyItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkodaModel" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "minLevel" INTEGER NOT NULL,
    "carClass" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "asset" TEXT NOT NULL,
    "blurbEn" TEXT NOT NULL,
    "blurbCs" TEXT NOT NULL,

    CONSTRAINT "SkodaModel_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "groupKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "departments" TEXT[],
    "roles" TEXT[],
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "recurring" BOOLEAN NOT NULL DEFAULT false,
    "rrule" TEXT,
    "reminderLeadDays" INTEGER NOT NULL DEFAULT 14,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "status" "DocStatus" NOT NULL DEFAULT 'PROCESSING',
    "sourceType" TEXT NOT NULL DEFAULT 'manual',
    "sourceRef" TEXT,
    "currentVersion" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentVersion" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "contentHash" TEXT NOT NULL,
    "files" JSONB NOT NULL,
    "text" TEXT NOT NULL,
    "changeSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Chunk" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "locator" TEXT NOT NULL,

    CONSTRAINT "Chunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mission" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "slotKey" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "kind" "MissionKind" NOT NULL DEFAULT 'MAIN',
    "type" "MissionType" NOT NULL,
    "language" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "checklist" TEXT[],
    "estMinutes" INTEGER NOT NULL,
    "estOverride" INTEGER,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "tags" TEXT[],
    "carPart" "CarPart",
    "xp" INTEGER NOT NULL DEFAULT 50,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "isChangeQuest" BOOLEAN NOT NULL DEFAULT false,
    "generator" TEXT NOT NULL DEFAULT 'offline',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL,
    "chunkId" TEXT,
    "sourceQuote" TEXT NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionProgress" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "slotKey" TEXT NOT NULL,
    "versionNo" INTEGER NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "answers" JSONB NOT NULL DEFAULT '[]',
    "reflection" TEXT,
    "rating" INTEGER,
    "durationSec" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleEntry" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "slotKey" TEXT NOT NULL,
    "weekIndex" INTEGER NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "kind" "MissionKind" NOT NULL,

    CONSTRAINT "ScheduleEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomizationItem" (
    "id" TEXT NOT NULL,
    "category" "ItemCategory" NOT NULL,
    "rarity" "Rarity" NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameCs" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "statSpeed" INTEGER NOT NULL DEFAULT 0,
    "statGrip" INTEGER NOT NULL DEFAULT 0,
    "statBoost" INTEGER NOT NULL DEFAULT 0,
    "craftCost" INTEGER NOT NULL,

    CONSTRAINT "CustomizationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryItem" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "obtainedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lootbox" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openedAt" TIMESTAMP(3),
    "itemId" TEXT,
    "duplicate" BOOLEAN NOT NULL DEFAULT false,
    "partsGranted" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Lootbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "type" "ChallengeType" NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleCs" TEXT NOT NULL,
    "descEn" TEXT NOT NULL,
    "descCs" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "goalType" TEXT NOT NULL,
    "goalCount" INTEGER NOT NULL,
    "rewardLootboxes" INTEGER NOT NULL DEFAULT 1,
    "rewardXp" INTEGER NOT NULL DEFAULT 100,
    "slotKeys" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeProgress" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "claimedAt" TIMESTAMP(3),

    CONSTRAINT "ChallengeProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "source" "ReminderSource" NOT NULL,
    "documentId" TEXT,
    "title" TEXT NOT NULL,
    "rrule" TEXT NOT NULL,
    "leadDays" INTEGER NOT NULL DEFAULT 7,
    "nextAt" TIMESTAMP(3),
    "snoozedUntil" TIMESTAMP(3),
    "lastSentFor" TIMESTAMP(3),
    "channels" TEXT[] DEFAULT ARRAY['in_app', 'email']::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GhostRun" (
    "id" TEXT NOT NULL,
    "publicPilotId" TEXT NOT NULL,
    "carClass" INTEGER NOT NULL,
    "statSnapshot" JSONB NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "totalMs" INTEGER NOT NULL,
    "timeline" JSONB NOT NULL,
    "finishMs" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GhostRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RaceResult" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "opponentRun" TEXT NOT NULL,
    "myRun" TEXT NOT NULL,
    "won" BOOLEAN NOT NULL,
    "xp" INTEGER NOT NULL,
    "parts" INTEGER NOT NULL,
    "lootbox" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RaceResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyRewardLedger" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DailyRewardLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "meta" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_ssoSubject_key" ON "User"("ssoSubject");

-- CreateIndex
CREATE UNIQUE INDEX "PilotProfile_userId_key" ON "PilotProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PilotProfile_publicPilotId_key" ON "PilotProfile"("publicPilotId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicPilot_callsign_key" ON "PublicPilot"("callsign");

-- CreateIndex
CREATE UNIQUE INDEX "Journey_key_key" ON "Journey"("key");

-- CreateIndex
CREATE UNIQUE INDEX "JourneyItem_journeyId_slotKey_key" ON "JourneyItem"("journeyId", "slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "SkodaModel_minLevel_key" ON "SkodaModel"("minLevel");

-- CreateIndex
CREATE UNIQUE INDEX "Document_groupKey_language_key" ON "Document"("groupKey", "language");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_documentId_version_key" ON "DocumentVersion"("documentId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "Chunk_versionId_index_key" ON "Chunk"("versionId", "index");

-- CreateIndex
CREATE INDEX "Mission_slotKey_idx" ON "Mission"("slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "Mission_versionId_slotKey_key" ON "Mission"("versionId", "slotKey");

-- CreateIndex
CREATE INDEX "MissionProgress_slotKey_idx" ON "MissionProgress"("slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "MissionProgress_profileId_slotKey_key" ON "MissionProgress"("profileId", "slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleEntry_profileId_slotKey_key" ON "ScheduleEntry"("profileId", "slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryItem_profileId_itemId_key" ON "InventoryItem"("profileId", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeProgress_profileId_challengeId_key" ON "ChallengeProgress"("profileId", "challengeId");

-- CreateIndex
CREATE UNIQUE INDEX "Reminder_profileId_documentId_key" ON "Reminder"("profileId", "documentId");

-- CreateIndex
CREATE INDEX "GhostRun_carClass_idx" ON "GhostRun"("carClass");

-- CreateIndex
CREATE UNIQUE INDEX "DailyRewardLedger_profileId_day_kind_key" ON "DailyRewardLedger"("profileId", "day", "kind");

-- AddForeignKey
ALTER TABLE "PilotProfile" ADD CONSTRAINT "PilotProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotProfile" ADD CONSTRAINT "PilotProfile_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "Journey"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotProfile" ADD CONSTRAINT "PilotProfile_publicPilotId_fkey" FOREIGN KEY ("publicPilotId") REFERENCES "PublicPilot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JourneyItem" ADD CONSTRAINT "JourneyItem_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "Journey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chunk" ADD CONSTRAINT "Chunk_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "DocumentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mission" ADD CONSTRAINT "Mission_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mission" ADD CONSTRAINT "Mission_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "DocumentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "Mission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_chunkId_fkey" FOREIGN KEY ("chunkId") REFERENCES "Chunk"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionProgress" ADD CONSTRAINT "MissionProgress_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionProgress" ADD CONSTRAINT "MissionProgress_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "Mission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleEntry" ADD CONSTRAINT "ScheduleEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "CustomizationItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lootbox" ADD CONSTRAINT "Lootbox_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lootbox" ADD CONSTRAINT "Lootbox_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "CustomizationItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeProgress" ADD CONSTRAINT "ChallengeProgress_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeProgress" ADD CONSTRAINT "ChallengeProgress_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GhostRun" ADD CONSTRAINT "GhostRun_publicPilotId_fkey" FOREIGN KEY ("publicPilotId") REFERENCES "PublicPilot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RaceResult" ADD CONSTRAINT "RaceResult_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyRewardLedger" ADD CONSTRAINT "DailyRewardLedger_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PilotProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
