---
'academic-service': minor
'assessment-service': minor
'@mts241alikhlash/academic-api': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': patch
---

Carry each homeroom classroom's grade (gradeId, gradeName, gradeLevel) from academic-service through GET /homeroom/classrooms, so Legger and Data Rapor filter by Tahun Ajaran, Semester, Tingkat and Kelas, with Tingkat and Kelas on Semua by default and every matching class loaded together.
