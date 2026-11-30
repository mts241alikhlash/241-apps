# assessment-service

## 0.2.0

### Minor Changes

- c0097ea: Open Rapor Siswa and Rekap Presensi on Semua tingkat and Semua kelas instead of asking for a class first: GET /rapors accepts classroomIds to list a whole grade, and the attendance recap and its monthly trend combine every class in the filter.
- 76efd65: Cascading filters on every assessment list page. The web filter order is academic year, semester, grade, classroom, subject, then type where the page has one: assessment items and grading (already), weights, rapor, attendance input, attendance recap, exam scores, and the homeroom legger and rapor data pages, which previously took the classroom from the query string alone. `GET /exam-scores` takes `gradeId`, and `GET /homeroom/classrooms` lists the classes a caller is homeroom teacher of for a term.
  
  The rapor print format is no longer named after one school's template: `persis-rapor` is now `rapor-format` (`/rapor-format/*` endpoints, `rapor_format_*` tables, the `rapor-format` feature in assessment-web, and `/pengaturan/rapor` in the menu). The format is a school setting that may change, so the code names the layer rather than the template it currently prints.
- c0097ea: Carry each homeroom classroom's grade (gradeId, gradeName, gradeLevel) from academic-service through GET /homeroom/classrooms, so Legger and Data Rapor filter by Tahun Ajaran, Semester, Tingkat and Kelas, with Tingkat and Kelas on Semua by default and every matching class loaded together.

### Patch Changes

- c0097ea: Nilai ujian now drills from subject to exam, grade, class and student, and Bobot Penilaian drills from subject to grade to class. Both pages take their filters from the drill path, so only the front page keeps the term filter. The Butir Penilaian and Butir Ujian cards name only the level being viewed, the grading list gained a status filter and a row number, and Daftar Tugas/Ujian gained a Tingkat column.
  
  Pengaturan Rapor shows its sections as detail cards with an Ubah action per card, built from the shared UI components; the scale bands and the Bidang Kajian layout are DataTables, with the layout editable in place.
  
  The exam score list response now includes `gradeId`, which the drill needs; the contract and the generated client are regenerated.
- c0097ea: List every classroom of the term in the homeroom classroom picker for callers with homeroom-records.read-all, so admins can open the Legger and Data Rapor of any class.

## 0.1.7

### Patch Changes

- 83e3bb9: Sign the Persis rapor and the report card PDF with each class's homeroom teacher instead of the school-wide homeroom setting.

## 0.1.6

### Patch Changes

- e3cf667: Teachers save scores, Chromium ships for rapor PDF, rapor counts untyped subjects equally and drops deleted items, items and weights limited to the teacher's classes, dashboard asks for at most 2000 enrollments, and final-exam scores can be pulled into a UAS item.
- 2e4e6ea: Bound each service's Postgres pool with DATABASE_POOL_MAX and DATABASE_POOL_TIMEOUT_MS (3 s for identity, student, academic and hr; 4 s otherwise) instead of queueing forever. A pool wait timeout now answers 503 with a retry message instead of 500.
- de9ad46: Store the homeroom teacher's rapor data per student (extracurriculars, personality grades, absences, catatan, kenaikan) with GET and PUT endpoints for a class, limited to its homeroom teacher or admin, and the homeroom-records permissions.
- 12474d3: Add the Persis rapor ("Laporan Hasil Pendidikan Santri"): school-wide settings, Bidang Kajian placement per grade, predicate scales and signatories, and per-student or whole-class PDF for the wali kelas. The existing rapor PDF now prints the class average, rank, the school address from settings and the signer names.
- Updated dependencies [2e4e6ea]
  - @mts241alikhlash/nest-core@0.2.1

## 0.1.5

### Patch Changes

- 9d66ce9: Assessment UI refresh: the assessment item, grading, weight, attendance, rapor and dashboard views are reworked, with a weight list page, score notes and an academic period filter; assessment items filter by several teaching assignments and carry graded and student counts; enrollment summaries carry NISN and gender; exam grading shows the participant number.
- 2746853: RDM Excel bridge, service part: assessment items gain materi and KKTP and unique names per class and subject; a teacher fills RDM's sumatif and SAS templates from assessment scores, downloads an RDM-layout workbook for any subject and imports it back with a preview; RDM settings choose which assessment types go to sumatif and SAS; enrollment summaries carry NISN; new permissions `assessment-items.rdm`, `assessment-settings.read` and `assessment-settings.update`.

## 0.1.4

### Patch Changes

- be1132e: Add DataTable row-click support, exam score recap documents, exam-api updates, and skip throttling on internal controllers.

## 0.1.3

### Patch Changes

- Updated dependencies [6d04832]
  - @mts241alikhlash/nest-core@0.2.0

## 0.1.2

### Patch Changes

- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [7110781]
  - @mts241alikhlash/nest-core@0.1.2

## 0.1.1

### Patch Changes

- b3dcff7: Add the school-wide dashboard endpoint.
- 3650159: Derive today, the weekday and the dashboard day in the school time zone.
- ba5a860: Let the OpenAPI emit script run without a dev env file.
- Updated dependencies [a6602e2]
  - @mts241alikhlash/nest-core@0.1.1
