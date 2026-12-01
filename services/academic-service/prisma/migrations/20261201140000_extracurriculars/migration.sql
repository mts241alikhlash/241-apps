CREATE TABLE "extracurriculars" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "supervisor_employee_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "extracurriculars_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "extracurricular_schedules" (
    "id" UUID NOT NULL,
    "extracurricular_id" UUID NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "start_time" VARCHAR(5) NOT NULL,
    "end_time" VARCHAR(5) NOT NULL,
    "place" VARCHAR(100),
    CONSTRAINT "extracurricular_schedules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "extracurricular_members" (
    "id" UUID NOT NULL,
    "extracurricular_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "semester_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "extracurricular_members_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "extracurricular_schedules_extracurricular_id_idx" ON "extracurricular_schedules"("extracurricular_id");
CREATE UNIQUE INDEX "extracurricular_members_extracurricular_id_enrollment_id_key" ON "extracurricular_members"("extracurricular_id", "enrollment_id");
CREATE INDEX "extracurricular_members_semester_id_extracurricular_id_idx" ON "extracurricular_members"("semester_id", "extracurricular_id");

ALTER TABLE "extracurricular_schedules" ADD CONSTRAINT "extracurricular_schedules_extracurricular_id_fkey" FOREIGN KEY ("extracurricular_id") REFERENCES "extracurriculars"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "extracurricular_members" ADD CONSTRAINT "extracurricular_members_extracurricular_id_fkey" FOREIGN KEY ("extracurricular_id") REFERENCES "extracurriculars"("id") ON DELETE CASCADE ON UPDATE CASCADE;
