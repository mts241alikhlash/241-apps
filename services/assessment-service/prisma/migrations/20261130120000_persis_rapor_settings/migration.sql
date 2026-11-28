-- CreateTable
CREATE TABLE "persis_rapor_settings" (
    "key" VARCHAR(20) NOT NULL,
    "school_address" VARCHAR(300),
    "principal_name" VARCHAR(120),
    "principal_niat" VARCHAR(40),
    "homeroom_name" VARCHAR(120),
    "homeroom_niat" VARCHAR(40),
    "subject_scale" JSONB NOT NULL,
    "conduct_scale" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persis_rapor_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "persis_rapor_subject_layouts" (
    "id" UUID NOT NULL,
    "grade_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "group_code" VARCHAR(20) NOT NULL,
    "parent_label" VARCHAR(120),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persis_rapor_subject_layouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "persis_rapor_subject_layouts_grade_id_subject_id_key" ON "persis_rapor_subject_layouts"("grade_id", "subject_id");

-- CreateIndex
CREATE INDEX "persis_rapor_subject_layouts_grade_id_idx" ON "persis_rapor_subject_layouts"("grade_id");
