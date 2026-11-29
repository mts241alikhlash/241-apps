# assessment-service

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
