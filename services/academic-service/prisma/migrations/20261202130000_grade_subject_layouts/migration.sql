CREATE TABLE "grade_subject_layouts" (
    "id" UUID NOT NULL,
    "grade_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "parent_label" VARCHAR(120),
    "sort_order" INTEGER NOT NULL,
    CONSTRAINT "grade_subject_layouts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "grade_subject_layouts_grade_id_subject_id_key" ON "grade_subject_layouts"("grade_id", "subject_id");
