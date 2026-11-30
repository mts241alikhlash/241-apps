---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
---

Add Rapor › Nilai Akhir: GET /final-scores/classrooms lists the classes the caller may see, and GET /final-scores/classrooms/:id gives each subject's Harian, Tugas, UTS and UAS averages with the weighted final score, predicate and ketuntasan, computed like the Legger and rapor. Subject teachers see only their subjects, homeroom teachers their whole class, admins every class. Nilai Ujian links to the exam app's Nilai Offline page.
