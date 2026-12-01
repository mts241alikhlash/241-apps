# @mts241alikhlash/academic-api

## 0.3.0

### Minor Changes

- 8a626b5: Add extracurriculars: the academic app manages them with their coach, practice schedule and members, and the assessment app lets the coach grade each member with a predicate and a description that go into the rapor. Two new roles, Pembina Ekskul and Koordinator Ekskul, hold the permissions; the Guru role no longer grades extracurriculars.
- 8a626b5: Rate personality on Ibadah, Akhlak and Kerajinan with their descriptions, add the parent response, and drop the Bidang Kajian column while keeping sub-groups. The subject order per grade moves to the academic app. The rapor is signed by the kepala madrasah and the homeroom teacher taken from identity, academic and HR data with their NIP or NUPTK; Pengaturan Rapor keeps only the print place, print date and predicate scales.
- 8a626b5: Record student achievements in the academic app with the competition field and level, and print the term's achievements on the rapor and Data Rapor. The extracurricular coordinator may manage them.

## 0.2.0

### Minor Changes

- c0097ea: Carry each homeroom classroom's grade (gradeId, gradeName, gradeLevel) from academic-service through GET /homeroom/classrooms, so Legger and Data Rapor filter by Tahun Ajaran, Semester, Tingkat and Kelas, with Tingkat and Kelas on Semua by default and every matching class loaded together.
