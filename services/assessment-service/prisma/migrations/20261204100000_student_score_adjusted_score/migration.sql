ALTER TABLE "student_scores" ADD COLUMN "adjusted_score" DOUBLE PRECISION,
ADD COLUMN "adjusted_by_id" UUID,
ADD COLUMN "adjusted_at" TIMESTAMP(3);
