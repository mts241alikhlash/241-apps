CREATE TABLE "cocurricular_teachers" (
    "id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "semester_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cocurricular_teachers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cocurricular_activities" (
    "id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "semester_id" UUID NOT NULL,
    "dimension" VARCHAR(60) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "cocurricular_activities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cocurricular_scores" (
    "id" UUID NOT NULL,
    "activity_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "level" VARCHAR(2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cocurricular_scores_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cocurricular_teachers_classroom_id_semester_id_employee_id_key" ON "cocurricular_teachers"("classroom_id", "semester_id", "employee_id");
CREATE INDEX "cocurricular_teachers_employee_id_semester_id_idx" ON "cocurricular_teachers"("employee_id", "semester_id");
CREATE INDEX "cocurricular_activities_classroom_id_semester_id_idx" ON "cocurricular_activities"("classroom_id", "semester_id");
CREATE UNIQUE INDEX "cocurricular_scores_activity_id_enrollment_id_key" ON "cocurricular_scores"("activity_id", "enrollment_id");
CREATE INDEX "cocurricular_scores_enrollment_id_idx" ON "cocurricular_scores"("enrollment_id");
