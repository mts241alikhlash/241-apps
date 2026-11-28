-- CreateTable
CREATE TABLE "homeroom_records" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "extracurriculars" JSONB NOT NULL DEFAULT '[]',
    "worship_conduct" VARCHAR(1),
    "moral_conduct" VARCHAR(1),
    "diligence" VARCHAR(1),
    "discipline" VARCHAR(1),
    "neatness" VARCHAR(1),
    "cleanliness" VARCHAR(1),
    "sick_days" INTEGER,
    "excused_days" INTEGER,
    "absent_days" INTEGER,
    "homeroom_note" VARCHAR(500),
    "promotion_status" VARCHAR(10),
    "promotion_target" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "homeroom_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "homeroom_records_enrollment_id_key" ON "homeroom_records"("enrollment_id");
