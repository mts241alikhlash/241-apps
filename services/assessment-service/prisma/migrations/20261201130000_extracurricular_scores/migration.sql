CREATE TABLE "extracurricular_scores" (
    "id" UUID NOT NULL,
    "extracurricular_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "semester_id" UUID NOT NULL,
    "grade" VARCHAR(1),
    "description" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "extracurricular_scores_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "extracurricular_scores_extracurricular_id_enrollment_id_key" ON "extracurricular_scores"("extracurricular_id", "enrollment_id");
CREATE INDEX "extracurricular_scores_semester_id_extracurricular_id_idx" ON "extracurricular_scores"("semester_id", "extracurricular_id");
