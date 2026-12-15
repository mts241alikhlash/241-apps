# @mts241alikhlash/academic-api

## 0.4.2

### Patch Changes

- ba1e65b: Port the RDM-style assessment UI and backend workflow: dynamic Tugas Utama and Tugas Tambahan sidebar navigation, class teaching tabs with score submission and bulk fill, classroom score lock/unlock tied to report card publishing, cocurricular submission workflow, 60:40 default final score weights, adjustedScore preservation for exam items, and enriched teacher, curriculum, competency, gender, and birth place/date metadata.

## 0.4.1

### Patch Changes

- 2ff0b4f: Add the ISAK 35 school finance system (finance-service and finance-web) across Stages 1 to 3, including double-entry ledger, cash transactions, transfers, financial reports, student billing, counter payments, savings, /my-finance portal, PPDB/payroll pull integrations, RAPBM budgets, and supporting identity and peer lookup endpoints.

## 0.4.0

### Minor Changes

- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.

### Patch Changes

- b5033ef: An extracurricular coach manages the members of the extracurricular they supervise from the extracurricular scores page (Manage Members button), without waiting for the coordinator. The new permission `extracurricular-members.manage` goes to the extracurricular coach role with `classrooms.read` and `enrollments.read`; academic-service lets it change only the members of an extracurricular whose supervisor is the caller. The extracurricular scores page lists a coach only the extracurriculars they supervise; the coordinator and admin still see every one.

## 0.3.1

### Patch Changes

- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.

## 0.3.0

### Minor Changes

- 8a626b5: Add extracurriculars: the academic app manages them with their coach, practice schedule and members, and the assessment app lets the coach grade each member with a predicate and a description that go into the rapor. Two new roles, Pembina Ekskul and Koordinator Ekskul, hold the permissions; the Guru role no longer grades extracurriculars.
- 8a626b5: Rate personality on Ibadah, Akhlak and Kerajinan with their descriptions, add the parent response, and drop the Bidang Kajian column while keeping sub-groups. The subject order per grade moves to the academic app. The rapor is signed by the kepala madrasah and the homeroom teacher taken from identity, academic and HR data with their NIP or NUPTK; Pengaturan Rapor keeps only the print place, print date and predicate scales.
- 8a626b5: Record student achievements in the academic app with the competition field and level, and print the term's achievements on the rapor and Data Rapor. The extracurricular coordinator may manage them.

## 0.2.0

### Minor Changes

- c0097ea: Carry each homeroom classroom's grade (gradeId, gradeName, gradeLevel) from academic-service through GET /homeroom/classrooms, so Legger and Data Rapor filter by Tahun Ajaran, Semester, Tingkat and Kelas, with Tingkat and Kelas on Semua by default and every matching class loaded together.
