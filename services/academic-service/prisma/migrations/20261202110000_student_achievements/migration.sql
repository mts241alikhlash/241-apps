CREATE TABLE "student_achievements" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "semester_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "field_id" UUID,
    "level_id" UUID,
    "rank" VARCHAR(50),
    "achieved_on" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "student_achievements_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "student_achievements_semester_id_enrollment_id_idx" ON "student_achievements"("semester_id", "enrollment_id");
ALTER TABLE "student_achievements" ADD CONSTRAINT "student_achievements_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "competition_fields"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_achievements" ADD CONSTRAINT "student_achievements_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "competition_levels"("id") ON DELETE SET NULL ON UPDATE CASCADE;
