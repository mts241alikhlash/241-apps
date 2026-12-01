ALTER TABLE "exam_scores"
    ADD COLUMN "event_id" UUID,
    ADD COLUMN "event_name" VARCHAR(150),
    ADD COLUMN "exam_type" VARCHAR(20);

CREATE INDEX "exam_scores_semester_id_event_id_idx" ON "exam_scores"("semester_id", "event_id");
