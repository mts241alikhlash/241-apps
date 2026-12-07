-- CreateEnum
CREATE TYPE "IncomingLetterUrgency" AS ENUM ('NORMAL', 'IMPORTANT', 'URGENT');

-- CreateEnum
CREATE TYPE "DispositionStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

-- CreateTable
CREATE TABLE "incoming_agenda_counters" (
    "id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "last_number" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "incoming_agenda_counters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incoming_letters" (
    "id" UUID NOT NULL,
    "agenda_year" INTEGER NOT NULL,
    "agenda_number" INTEGER NOT NULL,
    "origin_letter_number" VARCHAR(150) NOT NULL,
    "letter_date" DATE NOT NULL,
    "received_date" DATE NOT NULL,
    "sender_name" VARCHAR(200) NOT NULL,
    "subject" VARCHAR(300) NOT NULL,
    "urgency" "IncomingLetterUrgency" NOT NULL DEFAULT 'NORMAL',
    "summary" TEXT,
    "file_storage_key" VARCHAR(500),
    "file_original_name" VARCHAR(255),
    "file_mime_type" VARCHAR(100),
    "file_size_bytes" INTEGER,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "incoming_letters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_dispositions" (
    "id" UUID NOT NULL,
    "incoming_letter_id" UUID NOT NULL,
    "assignee_user_id" UUID NOT NULL,
    "assignee_name_snapshot" VARCHAR(150) NOT NULL,
    "assignee_position_snapshot" VARCHAR(150),
    "instruction" TEXT NOT NULL,
    "due_date" DATE,
    "status" "DispositionStatus" NOT NULL DEFAULT 'PENDING',
    "completion_note" TEXT,
    "assigned_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "completed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "letter_dispositions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "incoming_agenda_counters_year_key" ON "incoming_agenda_counters"("year");

-- CreateIndex
CREATE UNIQUE INDEX "incoming_letters_agenda_year_agenda_number_key" ON "incoming_letters"("agenda_year", "agenda_number");

-- CreateIndex
CREATE INDEX "incoming_letters_agenda_year_received_date_idx" ON "incoming_letters"("agenda_year", "received_date");

-- CreateIndex
CREATE INDEX "incoming_letters_urgency_idx" ON "incoming_letters"("urgency");

-- CreateIndex
CREATE INDEX "letter_dispositions_incoming_letter_id_idx" ON "letter_dispositions"("incoming_letter_id");

-- CreateIndex
CREATE INDEX "letter_dispositions_assignee_user_id_status_idx" ON "letter_dispositions"("assignee_user_id", "status");

-- AddForeignKey
ALTER TABLE "letter_dispositions" ADD CONSTRAINT "letter_dispositions_incoming_letter_id_fkey" FOREIGN KEY ("incoming_letter_id") REFERENCES "incoming_letters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
