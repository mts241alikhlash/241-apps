ALTER TABLE "rapor_format_settings" ALTER COLUMN "subject_scale" DROP NOT NULL;
UPDATE "rapor_format_settings" SET "conduct_scale" = '[{"minScore":90,"letter":"A","label":"Sangat Baik"},{"minScore":80,"letter":"B","label":"Baik"},{"minScore":70,"letter":"C","label":"Cukup"},{"minScore":0,"letter":"D","label":"Kurang"}]';
