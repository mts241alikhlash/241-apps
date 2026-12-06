CREATE TABLE "score_submissions" (
    "id" UUID NOT NULL,
    "teaching_assignment_id" UUID NOT NULL,
    "submitted_by_id" UUID,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weights" JSONB NOT NULL DEFAULT '[]',
    "rows" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "score_submissions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "score_submissions_teaching_assignment_id_submitted_at_idx" ON "score_submissions"("teaching_assignment_id", "submitted_at");

CREATE INDEX "score_submissions_rows_idx" ON "score_submissions" USING GIN ("rows" jsonb_path_ops);

INSERT INTO "score_submissions" ("id", "teaching_assignment_id", "submitted_by_id", "weights", "rows")
SELECT
    gen_random_uuid(),
    scored."teaching_assignment_id",
    NULL,
    COALESCE((
        SELECT jsonb_agg(jsonb_build_object('type', w."type", 'weight', w."weight") ORDER BY w."type")
        FROM "assessment_weights" w
        WHERE w."teaching_assignment_id" = scored."teaching_assignment_id"
    ), '[]'::jsonb),
    scored."rows"
FROM (
    SELECT
        i."teaching_assignment_id",
        jsonb_agg(jsonb_build_object(
            'enrollmentId', s."enrollment_id",
            'assessmentItemId', s."assessment_item_id",
            'score', COALESCE(s."adjusted_score", s."score"),
            'originalScore', s."score",
            'adjusted', s."adjusted_score" IS NOT NULL,
            'note', s."note",
            'item', jsonb_build_object(
                'name', i."name",
                'type', i."type",
                'weight', i."weight",
                'maxScore', i."max_score",
                'isFinalOverride', i."is_final_override",
                'material', i."material"
            )
        ) ORDER BY s."enrollment_id", s."assessment_item_id") AS "rows"
    FROM "student_scores" s
    JOIN "assessment_items" i ON i."id" = s."assessment_item_id"
    WHERE s."deleted_at" IS NULL AND i."deleted_at" IS NULL
    GROUP BY i."teaching_assignment_id"
) scored;
