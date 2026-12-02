---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
'academic-service': patch
'@mts241alikhlash/academic-api': patch
'academic-web': patch
'identity-service': patch
'@mts241alikhlash/identity-api': patch
'student-service': patch
'@mts241alikhlash/student-api': patch
'exam-web': patch
'@mts241alikhlash/ui': patch
'@mts241alikhlash/web-shared': patch
'@mts241alikhlash/platform': patch
---

Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
