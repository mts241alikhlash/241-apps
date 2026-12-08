-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LetterLayoutType" AS ENUM ('FORMAL_LETTER', 'DECREE');

-- CreateEnum
CREATE TYPE "TemplateEntitySource" AS ENUM ('NONE', 'STUDENT', 'EMPLOYEE', 'EMPLOYEES_MULTI');

-- CreateEnum
CREATE TYPE "OutgoingLetterStatus" AS ENUM ('DRAFT', 'RESERVED', 'ISSUED', 'VOID');

-- CreateEnum
CREATE TYPE "OutgoingLetterMode" AS ENUM ('COMPOSED', 'EXTERNAL_UPLOAD', 'RESERVED_ONLY');

-- CreateTable
CREATE TABLE "correspondence_settings" (
    "id" UUID NOT NULL,
    "key" VARCHAR(40) NOT NULL DEFAULT 'default',
    "institution_code" VARCHAR(40) NOT NULL DEFAULT 'PPI-MTs',
    "default_city" VARCHAR(80) NOT NULL DEFAULT 'Bandung',
    "arabic_institution_name" VARCHAR(200) NOT NULL,
    "institution_title" VARCHAR(200) NOT NULL,
    "address_lines" TEXT NOT NULL,
    "phone" VARCHAR(40),
    "email" VARCHAR(150),
    "accreditation_bar" VARCHAR(255),
    "logo_storage_key" VARCHAR(500),
    "stamp_storage_key" VARCHAR(500),
    "basmalah_storage_key" VARCHAR(500),
    "closing_motto_arabic" TEXT NOT NULL,
    "default_number_pattern" VARCHAR(120) NOT NULL DEFAULT '{seq}/{inst}/{code}/{romanMonth}/{year}',
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "correspondence_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correspondence_signers" (
    "id" UUID NOT NULL,
    "employee_id" UUID,
    "user_id" UUID,
    "name" VARCHAR(150) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "nip" VARCHAR(50),
    "signature_storage_key" VARCHAR(500),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "correspondence_signers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "default_layout" "LetterLayoutType" NOT NULL DEFAULT 'FORMAL_LETTER',
    "number_pattern" VARCHAR(120),
    "sequence_padding" INTEGER NOT NULL DEFAULT 3,
    "description" VARCHAR(300),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "letter_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_sequence_counters" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "last_number" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "letter_sequence_counters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_templates" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "layout_type" "LetterLayoutType" NOT NULL,
    "entity_source" "TemplateEntitySource" NOT NULL DEFAULT 'NONE',
    "default_subject" VARCHAR(255) NOT NULL,
    "default_attachment_label" VARCHAR(100) NOT NULL DEFAULT '-',
    "show_recipient_block" BOOLEAN NOT NULL DEFAULT true,
    "default_recipient_html" TEXT,
    "show_basmalah" BOOLEAN NOT NULL DEFAULT false,
    "show_hijri_date" BOOLEAN NOT NULL DEFAULT true,
    "show_closing_motto" BOOLEAN NOT NULL DEFAULT true,
    "body_html" TEXT NOT NULL,
    "decree_sections" JSONB,
    "has_appendix" BOOLEAN NOT NULL DEFAULT false,
    "appendix_title" VARCHAR(255),
    "appendix_html" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "letter_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outgoing_letters" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "template_id" UUID,
    "mode" "OutgoingLetterMode" NOT NULL,
    "status" "OutgoingLetterStatus" NOT NULL,
    "layout_type" "LetterLayoutType" NOT NULL,
    "letter_year" INTEGER NOT NULL,
    "sequence_number" INTEGER,
    "letter_number" VARCHAR(120),
    "letter_date" DATE NOT NULL,
    "hijri_date_text" VARCHAR(80),
    "city" VARCHAR(80) NOT NULL,
    "subject" VARCHAR(300) NOT NULL,
    "recipient_summary" VARCHAR(255),
    "attachment_label" VARCHAR(100) NOT NULL DEFAULT '-',
    "show_recipient_block" BOOLEAN NOT NULL DEFAULT true,
    "recipient_html" TEXT,
    "show_basmalah" BOOLEAN NOT NULL DEFAULT false,
    "show_hijri_date" BOOLEAN NOT NULL DEFAULT true,
    "show_closing_motto" BOOLEAN NOT NULL DEFAULT true,
    "body_html" TEXT,
    "decree_sections" JSONB,
    "has_appendix" BOOLEAN NOT NULL DEFAULT false,
    "appendix_title" VARCHAR(255),
    "appendix_html" TEXT,
    "signer_id" UUID,
    "use_digital_signature" BOOLEAN NOT NULL DEFAULT false,
    "use_digital_stamp" BOOLEAN NOT NULL DEFAULT false,
    "subject_entity_type" VARCHAR(20),
    "subject_entity_id" UUID,
    "letterhead_snapshot" JSONB,
    "signer_snapshot" JSONB,
    "archive_file_storage_key" VARCHAR(500),
    "archive_file_original_name" VARCHAR(255),
    "archive_file_mime_type" VARCHAR(100),
    "archive_file_size_bytes" INTEGER,
    "issued_at" TIMESTAMPTZ,
    "issued_by_id" UUID,
    "voided_at" TIMESTAMPTZ,
    "voided_by_id" UUID,
    "void_reason" VARCHAR(300),
    "notes" TEXT,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "outgoing_letters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "correspondence_settings_key_key" ON "correspondence_settings"("key");

-- CreateIndex
CREATE INDEX "correspondence_signers_is_active_is_default_idx" ON "correspondence_signers"("is_active", "is_default");

-- CreateIndex
CREATE INDEX "letter_categories_is_active_sort_order_idx" ON "letter_categories"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "letter_categories_code_active_key" ON "letter_categories"("code") WHERE ("deleted_at" IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "letter_sequence_counters_category_id_year_key" ON "letter_sequence_counters"("category_id", "year");

-- CreateIndex
CREATE INDEX "letter_templates_category_id_is_active_idx" ON "letter_templates"("category_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "outgoing_letters_letter_number_key" ON "outgoing_letters"("letter_number");

-- CreateIndex
CREATE INDEX "outgoing_letters_letter_year_category_id_status_idx" ON "outgoing_letters"("letter_year", "category_id", "status");

-- CreateIndex
CREATE INDEX "outgoing_letters_letter_date_idx" ON "outgoing_letters"("letter_date");

-- CreateIndex
CREATE INDEX "outgoing_letters_status_idx" ON "outgoing_letters"("status");

-- CreateIndex
CREATE UNIQUE INDEX "outgoing_letters_category_year_seq_key" ON "outgoing_letters"("category_id", "letter_year", "sequence_number") WHERE ("sequence_number" IS NOT NULL);

-- AddForeignKey
ALTER TABLE "letter_sequence_counters" ADD CONSTRAINT "letter_sequence_counters_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "letter_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_templates" ADD CONSTRAINT "letter_templates_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "letter_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "letter_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "letter_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_signer_id_fkey" FOREIGN KEY ("signer_id") REFERENCES "correspondence_signers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

