-- CreateEnum
CREATE TYPE "IngestSource" AS ENUM ('discord', 'velopulse', 'web', 'auto_scheduler');

-- CreateEnum
CREATE TYPE "IngestTarget" AS ENUM ('chiflow_expense', 'chiflow_income', 'chiflow_pay_bill');

-- CreateEnum
CREATE TYPE "IngestStatus" AS ENUM ('pending', 'confirmed', 'cancelled', 'expired');

-- CreateTable
CREATE TABLE "pending_ingests" (
    "id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "source" "IngestSource" NOT NULL,
    "target" "IngestTarget" NOT NULL,
    "parsed_payload" JSONB NOT NULL,
    "raw_input" TEXT,
    "status" "IngestStatus" NOT NULL DEFAULT 'pending',
    "discord_channel_id" TEXT,
    "discord_message_id" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pending_ingests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pending_ingests_idempotency_key_key" ON "pending_ingests"("idempotency_key");

-- CreateIndex
CREATE INDEX "pending_ingests_status_expires_at_idx" ON "pending_ingests"("status", "expires_at");
