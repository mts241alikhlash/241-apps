ALTER TABLE "cocurricular_activities"
  ADD COLUMN "submitted_at" TIMESTAMP(3),
  ADD COLUMN "submitted_by_id" UUID,
  ADD COLUMN "scores_updated_at" TIMESTAMP(3),
  ADD COLUMN "submitted_scores" JSONB;

UPDATE "cocurricular_activities" AS a
SET
  "submitted_at" = sub."last_updated",
  "scores_updated_at" = sub."last_updated",
  "submitted_scores" = sub."scores_json"
FROM (
  SELECT
    "activity_id",
    MAX("updated_at") AS "last_updated",
    jsonb_object_agg("enrollment_id"::text, "level") AS "scores_json"
  FROM "cocurricular_scores"
  GROUP BY "activity_id"
) AS sub
WHERE a."id" = sub."activity_id"
  AND a."deleted_at" IS NULL;
