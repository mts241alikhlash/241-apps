# academic-web

## 0.3.8

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2
  - @mts241alikhlash/platform@0.3.5
  - @mts241alikhlash/reference-data@0.1.19

## 0.3.7

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1
  - @mts241alikhlash/platform@0.3.4
  - @mts241alikhlash/reference-data@0.1.18

## 0.3.6

### Patch Changes

- 3f71041: Support multiline school names on rapor headers and cover pages, fix top/left cell borders on rapor tables, use student admission date on identity page signatures, and list up to three unique competency topics with fallback to non-exam assessment names.

## 0.3.5

### Patch Changes

- 5d48e98: Use the school's own names for the semester assessments: ASTS (Asesmen Sumatif Tengah Semester) for `MIDTERM` and ASAS (Asesmen Sumatif Akhir Semester) for `FINAL`, replacing UTS/UAS and Penilaian Tengah/Akhir Semester in labels, error messages, calendar seeds and docs. Printed exam documents now take their title from the exam period's type and their semester line from the period's semester instead of a fixed "ASAS, Semester Ganjil 2026/2027" header; offline schedule rows carry `examType` and `semesterId`, and the room monitor carries the room's `eventId`, so the score sheet and the room report can build that header.

## 0.3.4

### Patch Changes

- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/web-shared@0.4.0
  - @mts241alikhlash/platform@0.3.3
  - @mts241alikhlash/reference-data@0.1.17

## 0.3.3

### Patch Changes

- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2
  - @mts241alikhlash/platform@0.3.2
  - @mts241alikhlash/reference-data@0.1.16

## 0.3.2

### Patch Changes

- 51394c9: Fix findings from the assessment-web walkthrough. The student enrollment list returns each student's NIS, so Input Presensi shows it instead of "-". Final scores keep Nilai Akhir and Predikat pinned beside Ketuntasan on laptop widths. A table toolbar wraps the search box to its own line when the filters fill the row. Assessment filters and the homeroom student picker no longer clear when the selected option is picked again (`AppCombobox` gains `clearable`, on by default). Grades in Input Presensi sort by level, Legger shows decimals with a comma, the extracurricular page asks for an extracurricular before saying it has no members, attendance pages are titled Presensi like the menu, the weights page counts "mata pelajaran", "tingkat" and "kelas", the sidebar toggle reads "Ciutkan menu"/"Lebarkan menu", and the dashboard no longer repeats a class code as its name.
- Updated dependencies [51394c9]
  - @mts241alikhlash/ui@0.6.1
  - @mts241alikhlash/platform@0.3.1
  - @mts241alikhlash/reference-data@0.1.15

## 0.3.1

### Patch Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.
- Updated dependencies [0ad752f]
  - @mts241alikhlash/ui@0.6.0
  - @mts241alikhlash/platform@0.3.0
  - @mts241alikhlash/reference-data@0.1.14

## 0.3.0

### Minor Changes

- 65755c7: The student list endpoint takes `sortBy` (nis, nisn, name, identifier, gender, grade, classroom, status) and `sortOrder`; grade sorts by level and equal values end on the student id. The student and student account tables sort by these columns on the server.

### Patch Changes

- 65755c7: Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.
- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/ui@0.5.0
  - @mts241alikhlash/web-shared@0.3.1
  - @mts241alikhlash/platform@0.2.10
  - @mts241alikhlash/reference-data@0.1.13

## 0.2.0

### Minor Changes

- 8a626b5: Add extracurriculars: the academic app manages them with their coach, practice schedule and members, and the assessment app lets the coach grade each member with a predicate and a description that go into the rapor. Two new roles, Pembina Ekskul and Koordinator Ekskul, hold the permissions; the Guru role no longer grades extracurriculars.
- 8a626b5: Data Rapor drills from grade to class to a page per student with the subject scores, a new kokurikuler description, extracurriculars, personality, absence and the homeroom note. A subject teacher can set a manual final score that replaces the calculated one. The passing score comes from the academic setting and defaults to 70. Exam scores flow into the rapor, score import and export move to their own menu pages, and the academic list pages use the standard card layout.
- 8a626b5: Rate personality on Ibadah, Akhlak and Kerajinan with their descriptions, add the parent response, and drop the Bidang Kajian column while keeping sub-groups. The subject order per grade moves to the academic app. The rapor is signed by the kepala madrasah and the homeroom teacher taken from identity, academic and HR data with their NIP or NUPTK; Pengaturan Rapor keeps only the print place, print date and predicate scales.
- 8a626b5: Record student achievements in the academic app with the competition field and level, and print the term's achievements on the rapor and Data Rapor. The extracurricular coordinator may manage them.
- 8a626b5: Record each student's birth order, number of siblings, family status, previous school and admission date and grade. Admission enrollment copies the school history, and the academic app edits these under the student's biodata.

### Patch Changes

- 8a626b5: Show grades in roman numerals with a Tingkat column beside Kelas in tables, titles, breadcrumbs and exam documents.
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
  - @mts241alikhlash/web-shared@0.3.0
  - @mts241alikhlash/ui@0.4.0
  - @mts241alikhlash/platform@0.2.9
  - @mts241alikhlash/reference-data@0.1.12

## 0.1.13

### Patch Changes

- 326a1fd: Show one error toast per failed request: `notifyError` replaces the double toast from `getIndonesianErrorMessage` and outage notifications, and identical toasts share an id.
- Updated dependencies [326a1fd]
  - @mts241alikhlash/web-shared@0.2.3
  - @mts241alikhlash/platform@0.2.8
  - @mts241alikhlash/ui@0.3.2
  - @mts241alikhlash/reference-data@0.1.11

## 0.1.12

### Patch Changes

- Updated dependencies [2746853]
  - @mts241alikhlash/web-shared@0.2.2
  - @mts241alikhlash/platform@0.2.7
  - @mts241alikhlash/ui@0.3.1
  - @mts241alikhlash/reference-data@0.1.10

## 0.1.11

### Patch Changes

- Updated dependencies [be1132e]
  - @mts241alikhlash/ui@0.3.0
  - @mts241alikhlash/platform@0.2.6
  - @mts241alikhlash/reference-data@0.1.9

## 0.1.10

### Patch Changes

- 77e82c9: Add a page that monitors every room at once for the proctors, print the essay answers for manual grading per day, subject, class or student, start the exam grading from the exam period list, join every group of filters in one frame, rebuild the session recovery dialog with vee-validate, write Mata Pelajaran in full across the exam pages, draw the attendance sheet borders inside the table so they print, and ignore the violation events a device queued before the last reopen or reset of its session so a reopened student is no longer locked again by the old events.
- Updated dependencies [77e82c9]
  - @mts241alikhlash/ui@0.2.4
  - @mts241alikhlash/platform@0.2.5
  - @mts241alikhlash/reference-data@0.1.8

## 0.1.9

### Patch Changes

- Updated dependencies [e21b2ef]
  - @mts241alikhlash/ui@0.2.3
  - @mts241alikhlash/platform@0.2.4
  - @mts241alikhlash/reference-data@0.1.7

## 0.1.8

### Patch Changes

- Updated dependencies [77a3a27]
  - @mts241alikhlash/ui@0.2.2
  - @mts241alikhlash/platform@0.2.3
  - @mts241alikhlash/reference-data@0.1.6

## 0.1.7

### Patch Changes

- Updated dependencies [4bb8539]
  - @mts241alikhlash/ui@0.2.1
  - @mts241alikhlash/platform@0.2.2
  - @mts241alikhlash/reference-data@0.1.5

## 0.1.6

### Patch Changes

- 6d04832: The design system settles on Inter with the `nova` control sizes (20/24/32/36 px, 24/32/36/40 px on a phone) and one type scale. `text-xs` and `text-sm` both read `--text-control` (12 px, 13 px on phones) so sidebar, breadcrumb, table and control text share one size; headings read `--text-heading-sm|heading|title|display|display-lg` (16/18/20/24/30 px); a floating label sits at `--text-label` (11 px). Radius follows the `nova` scale from `--radius` so controls and dialogs sit at 8 px and cards at 10 px, a status colour is a token (`--success`, `--warning`, `--info`, `--destructive`) with no Tailwind palette class outside the admission landing page and the kiosk, `text-control` is a utility registered in `cn` so `twMerge` keeps it, the sidebar is 17rem, tabs are an underline strip only, a card header and footer are 48 px, and the active sidebar item and breadcrumb are marked by `text-primary` alone. Dead variants are gone: `Card variant="flat"`, `CardFooter` `standard`/`thin`, `FieldLegend` `variant`, and the pill `Tabs` variant. Pages no longer set a size of their own: no `text-[Npx]`, no `font-size`, no `font-mono`, no `font-bold`. A badge is plain coloured text with an optional icon instead of a chip, a card uses `CardHeader plain` for a list page's borderless header and `p-4` padding, table surfaces read `--table-stripe`/`--table-header` so a sticky column never shows the cells under it, and spacing uses one scale (0, 0.5, 1, 1.5, 2, 3, 4, 6) checked by `check-card-overrides`.
- Updated dependencies [6d04832]
- Updated dependencies [6d04832]
  - @mts241alikhlash/web-shared@0.2.1
  - @mts241alikhlash/reference-data@0.1.4
  - @mts241alikhlash/ui@0.2.0
  - @mts241alikhlash/platform@0.2.1

## 0.1.5

### Patch Changes

- 2c689bc: exam-web is presented as Istiqra: tab title, login, header, app switcher, exam sheet and favicon carry the Istiqra name and symbol, and the SSO launcher lists it as Istiqra. The auth config takes a logoSrc so an app can show its own logo while the school wordmark stays. Every app drops the leftover Vite favicon for the school logo.
- b96d6ad: Every web app declares a light colour scheme (meta tag and `color-scheme: light` on `:root`), so a phone in dark mode no longer darkens form controls and scrollbars; dark mode is left for a later phase. The admission landing drops its template comments.
- Updated dependencies [2c689bc]
- Updated dependencies [b96d6ad]
  - @mts241alikhlash/platform@0.2.0
  - @mts241alikhlash/ui@0.1.3
  - @mts241alikhlash/reference-data@0.1.3

## 0.1.4

### Patch Changes

- 0d58a39: The identity catalog now has `exam-schedules.manage`, which exam-service and exam-web already checked, so the Kegiatan menu and pages open for the roles that schedule exams. The admin-web school unit type menu checks `school-units.read`, the permission its endpoints use. Every web app opens in Indonesian whatever the browser language, as admission-web already did.

## 0.1.3

### Patch Changes

- Updated dependencies [fa71065]
  - @mts241alikhlash/ui@0.1.2
  - @mts241alikhlash/platform@0.1.3
  - @mts241alikhlash/reference-data@0.1.2

## 0.1.2

### Patch Changes

- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [b816247]
- Updated dependencies [061bc87]
- Updated dependencies [d587566]
- Updated dependencies [7110781]
- Updated dependencies [d587566]
  - @mts241alikhlash/ui@0.1.1
  - @mts241alikhlash/platform@0.1.2
  - @mts241alikhlash/web-shared@0.2.0
  - @mts241alikhlash/reference-data@0.1.1

## 0.1.1

### Patch Changes

- 63ffb1e: Serve build files under /_app so app routes under /assets work.
- Updated dependencies [8894dbd]
  - @mts241alikhlash/platform@0.1.1
  - @mts241alikhlash/reference-data@0.1.0
