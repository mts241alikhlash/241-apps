-- Rename the rapor format tables: the printed rapor shape is a school format,
-- not one vendor's template. Forward-only; the old names were already applied.

ALTER TABLE "persis_rapor_settings" RENAME TO "rapor_format_settings";
ALTER TABLE "persis_rapor_subject_layouts" RENAME TO "rapor_format_subject_layouts";

ALTER TABLE "rapor_format_settings" RENAME CONSTRAINT "persis_rapor_settings_pkey" TO "rapor_format_settings_pkey";

ALTER TABLE "rapor_format_subject_layouts" RENAME CONSTRAINT "persis_rapor_subject_layouts_pkey" TO "rapor_format_subject_layouts_pkey";

ALTER INDEX "persis_rapor_subject_layouts_grade_id_subject_id_key" RENAME TO "rapor_format_subject_layouts_grade_id_subject_id_key";
ALTER INDEX "persis_rapor_subject_layouts_grade_id_idx" RENAME TO "rapor_format_subject_layouts_grade_id_idx";
