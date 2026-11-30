# academic-service

## 0.2.0

### Minor Changes

- c0097ea: Carry each homeroom classroom's grade (gradeId, gradeName, gradeLevel) from academic-service through GET /homeroom/classrooms, so Legger and Data Rapor filter by Tahun Ajaran, Semester, Tingkat and Kelas, with Tingkat and Kelas on Semua by default and every matching class loaded together.

## 0.1.5

### Patch Changes

- 2e4e6ea: Bound each service's Postgres pool with DATABASE_POOL_MAX and DATABASE_POOL_TIMEOUT_MS (3 s for identity, student, academic and hr; 4 s otherwise) instead of queueing forever. A pool wait timeout now answers 503 with a retry message instead of 500.
- Updated dependencies [2e4e6ea]
  - @mts241alikhlash/nest-core@0.2.1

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

- Updated dependencies [a6602e2]
  - @mts241alikhlash/nest-core@0.1.1
