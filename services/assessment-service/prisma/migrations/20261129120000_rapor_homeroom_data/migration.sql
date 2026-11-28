-- CreateTable
CREATE TABLE "homeroom_records" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "extracurriculars" JSONB NOT NULL DEFAULT '[]',
    "kelakuan_ibadah" VARCHAR(1),
    "kelakuan_akhlaq" VARCHAR(1),
    "kerajinan" VARCHAR(1),
    "kedisiplinan" VARCHAR(1),
    "kerapihan" VARCHAR(1),
    "kebersihan" VARCHAR(1),
    "sakit" INTEGER,
    "ijin" INTEGER,
    "alpa" INTEGER,
    "catatan_wali_kelas" VARCHAR(500),
    "kenaikan_status" VARCHAR(10),
    "kenaikan_target" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "homeroom_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "homeroom_records_enrollment_id_key" ON "homeroom_records"("enrollment_id");
