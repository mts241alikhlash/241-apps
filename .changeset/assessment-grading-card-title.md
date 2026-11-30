---
'assessment-web': minor
'assessment-service': patch
'@mts241alikhlash/assessment-api': patch
---

Nilai ujian now drills from subject to exam, grade, class and student, and Bobot Penilaian drills from subject to grade to class. Both pages take their filters from the drill path, so only the front page keeps the term filter. The Butir Penilaian and Butir Ujian cards name only the level being viewed, the grading list gained a status filter and a row number, and Daftar Tugas/Ujian gained a Tingkat column.

Pengaturan Rapor shows its sections as detail cards with an Ubah action per card, built from the shared UI components; the scale bands and the Bidang Kajian layout are DataTables, with the layout editable in place.

The exam score list response now includes `gradeId`, which the drill needs; the contract and the generated client are regenerated.
