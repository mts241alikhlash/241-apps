ALTER TABLE "assessment_items" ADD COLUMN "exam_event_id" UUID;

UPDATE "assessment_items" AS item
SET "exam_event_id" = matched."event_id"
FROM (
  SELECT ss."assessment_item_id", MIN(es."event_id"::text)::uuid AS "event_id"
  FROM "student_scores" AS ss
  JOIN "assessment_items" AS ai ON ai."id" = ss."assessment_item_id"
  JOIN "exam_scores" AS es ON es."enrollment_id" = ss."enrollment_id"
    AND es."event_id" IS NOT NULL
    AND lower(trim(es."event_name")) = lower(trim(ai."name"))
    AND es."exam_type" = ai."type"::text
  WHERE ai."deleted_at" IS NULL AND NOT ai."is_final_override"
  GROUP BY ss."assessment_item_id"
  HAVING COUNT(DISTINCT es."event_id") = 1
) AS matched
WHERE item."id" = matched."assessment_item_id";
