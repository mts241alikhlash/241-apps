CREATE TABLE "rdm_accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "username" VARCHAR(100) NOT NULL,
    "password_ciphertext" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rdm_accounts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "rdm_accounts_user_id_key" ON "rdm_accounts"("user_id");

CREATE TABLE "rdm_pushes" (
    "id" UUID NOT NULL,
    "teaching_assignment_id" UUID NOT NULL,
    "pushed_by_id" UUID NOT NULL,
    "batch_id" UUID,
    "status" VARCHAR(10) NOT NULL,
    "step" VARCHAR(20),
    "message" TEXT,
    "written" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rdm_pushes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "rdm_pushes_teaching_assignment_id_created_at_idx" ON "rdm_pushes"("teaching_assignment_id", "created_at");

CREATE INDEX "rdm_pushes_batch_id_idx" ON "rdm_pushes"("batch_id");
