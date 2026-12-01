CREATE TYPE "FamilyStatus" AS ENUM ('BIOLOGICAL', 'STEP', 'ADOPTED');

ALTER TABLE "students"
  ADD COLUMN "child_order" INTEGER,
  ADD COLUMN "sibling_count" INTEGER,
  ADD COLUMN "family_status" "FamilyStatus",
  ADD COLUMN "previous_school_name" VARCHAR(200),
  ADD COLUMN "previous_school_npsn" VARCHAR(20),
  ADD COLUMN "previous_school_address" VARCHAR(255),
  ADD COLUMN "admitted_at" DATE,
  ADD COLUMN "admitted_grade_id" UUID;
