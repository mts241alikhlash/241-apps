# academic-service

## 0.4.3

### Patch Changes

- ba1e65b: Port the RDM-style assessment UI and backend workflow: dynamic Tugas Utama and Tugas Tambahan sidebar navigation, class teaching tabs with score submission and bulk fill, classroom score lock/unlock tied to report card publishing, cocurricular submission workflow, 60:40 default final score weights, adjustedScore preservation for exam items, and enriched teacher, curriculum, competency, gender, and birth place/date metadata.

## 0.4.2

### Patch Changes

- 5d48e98: Use the school's own names for the semester assessments: ASTS (Asesmen Sumatif Tengah Semester) for `MIDTERM` and ASAS (Asesmen Sumatif Akhir Semester) for `FINAL`, replacing UTS/UAS and Penilaian Tengah/Akhir Semester in labels, error messages, calendar seeds and docs. Printed exam documents now take their title from the exam period's type and their semester line from the period's semester instead of a fixed "ASAS, Semester Ganjil 2026/2027" header; offline schedule rows carry `examType` and `semesterId`, and the room monitor carries the room's `eventId`, so the score sheet and the room report can build that header.

## 0.4.1

### Patch Changes

- 2ff0b4f: Add the ISAK 35 school finance system (finance-service and finance-web) across Stages 1 to 3, including double-entry ledger, cash transactions, transfers, financial reports, student billing, counter payments, savings, /my-finance portal, PPDB/payroll pull integrations, RAPBM budgets, and supporting identity and peer lookup endpoints.

## 0.4.0

### Minor Changes

- b5033ef: An extracurricular coach manages the members of the extracurricular they supervise from the extracurricular scores page (Manage Members button), without waiting for the coordinator. The new permission `extracurricular-members.manage` goes to the extracurricular coach role with `classrooms.read` and `enrollments.read`; academic-service lets it change only the members of an extracurricular whose supervisor is the caller. The extracurricular scores page lists a coach only the extracurriculars they supervise; the coordinator and admin still see every one.
- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.

## 0.3.1

### Patch Changes

- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
- @mts241alikhlash/nest-core@0.2.1

## 0.3.0

### Minor Changes

- 8a626b5: Add extracurriculars: the academic app manages them with their coach, practice schedule and members, and the assessment app lets the coach grade each member with a predicate and a description that go into the rapor. Two new roles, Pembina Ekskul and Koordinator Ekskul, hold the permissions; the Guru role no longer grades extracurriculars.
- 8a626b5: Data Rapor drills from grade to class to a page per student with the subject scores, a new kokurikuler description, extracurriculars, personality, absence and the homeroom note. A subject teacher can set a manual final score that replaces the calculated one. The passing score comes from the academic setting and defaults to 70. Exam scores flow into the rapor, score import and export move to their own menu pages, and the academic list pages use the standard card layout.
- 8a626b5: Rate personality on Ibadah, Akhlak and Kerajinan with their descriptions, add the parent response, and drop the Bidang Kajian column while keeping sub-groups. The subject order per grade moves to the academic app. The rapor is signed by the kepala madrasah and the homeroom teacher taken from identity, academic and HR data with their NIP or NUPTK; Pengaturan Rapor keeps only the print place, print date and predicate scales.
- 8a626b5: Record student achievements in the academic app with the competition field and level, and print the term's achievements on the rapor and Data Rapor. The extracurricular coordinator may manage them.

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
