# exam-web

## 0.11.7

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2
  - @mts241alikhlash/platform@0.3.5

## 0.11.6

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1
  - @mts241alikhlash/platform@0.3.4

## 0.11.5

### Patch Changes

- ab077cf: Drop the app-local `check-no-comments.mjs` copies; the root `scripts/check-comments.mjs` now uses their stricter scanner (trailing, CSS and Vue block comments) over the whole repository and runs in CI through `runtime:check`, with `pnpm run comments:check` for local use.

## 0.11.4

### Patch Changes

- 5d48e98: Use the school's own names for the semester assessments: ASTS (Asesmen Sumatif Tengah Semester) for `MIDTERM` and ASAS (Asesmen Sumatif Akhir Semester) for `FINAL`, replacing UTS/UAS and Penilaian Tengah/Akhir Semester in labels, error messages, calendar seeds and docs. Printed exam documents now take their title from the exam period's type and their semester line from the period's semester instead of a fixed "ASAS, Semester Ganjil 2026/2027" header; offline schedule rows carry `examType` and `semesterId`, and the room monitor carries the room's `eventId`, so the score sheet and the room report can build that header.

## 0.11.3

### Patch Changes

- d66ebae: Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.
- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.
- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/web-shared@0.4.0
  - @mts241alikhlash/platform@0.3.3

## 0.11.2

### Patch Changes

- a025e50: Exam prints (score recaps, grading sheets, question keys, attendance lists, exam schedules, cards and desk numbers, rosters and the batch room reports) now open the document alone in a new tab and print it there, instead of printing the app page with everything else hidden. The hidden app no longer adds blank pages, and a phone prints the A4 document rather than the mobile layout. When the browser blocks the tab, printing falls back to the page as before.
- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2
  - @mts241alikhlash/platform@0.3.2

## 0.11.1

### Patch Changes

- 61bd18d: Batch grading details of a regular exam now include the finished sessions of its makeups, each graded against its own paper, so the class score recap, grading sheet and student recap prints list makeup students with the class, marked "(Susulan)". A makeup exam with no event now syncs into the same report-card assessment item as its original instead of a separate "(Susulan)" item. A student who sat the makeup is listed once, with the makeup session, even when an unfinished session on the original exam exists.

## 0.11.0

### Minor Changes

- b5033ef: A teacher can now grade an essay or short answer that is blank or was never saved, for a student who answered on paper. Grading creates the missing answer, notes it as answered on paper unless the teacher writes a note, recomputes the session and sends the new score to assessment again.
  
  A teacher can also award points on an objective question the student left unanswered because of a problem during the exam, one question at a time or all blank objective questions of a student at once. A reason is required, and an answered objective question stays scored automatically.

## 0.10.5

### Patch Changes

- 51394c9: Fix findings from the assessment-web walkthrough. The student enrollment list returns each student's NIS, so Input Presensi shows it instead of "-". Final scores keep Nilai Akhir and Predikat pinned beside Ketuntasan on laptop widths. A table toolbar wraps the search box to its own line when the filters fill the row. Assessment filters and the homeroom student picker no longer clear when the selected option is picked again (`AppCombobox` gains `clearable`, on by default). Grades in Input Presensi sort by level, Legger shows decimals with a comma, the extracurricular page asks for an extracurricular before saying it has no members, attendance pages are titled Presensi like the menu, the weights page counts "mata pelajaran", "tingkat" and "kelas", the sidebar toggle reads "Ciutkan menu"/"Lebarkan menu", and the dashboard no longer repeats a class code as its name.
- 8c976b1: The grading student list of an exam now lists every student enrolled in the class. A student who has not sat the exam or its makeup has a row with no session, a score of 0 and the status "Belum mengerjakan" or "Belum ikut susulan". The exam scores page in assessment-web also lists every student of the class, with 0 and "Belum ada nilai" for those without a sent score.
- Updated dependencies [51394c9]
  - @mts241alikhlash/ui@0.6.1
  - @mts241alikhlash/platform@0.3.1

## 0.10.4

### Patch Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.
- Updated dependencies [0ad752f]
  - @mts241alikhlash/ui@0.6.0
  - @mts241alikhlash/platform@0.3.0

## 0.10.3

### Patch Changes

- 65755c7: Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.
- 65755c7: Group the grading subjects of a period by subject and start time so classes with an extended end time share one row. Makeup exams are graded in the same place as the regular exam: their sessions join its class list and a Susulan column replaces Keluar. Monitoring pages list the newest day first and hide days that have not started; the exam lists, schedule days and offline schedules now run from newest to oldest.
- 65755c7: Show the subject of offline exams in the schedule list, list monitoring days newest first and hide days that have not started yet.
- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/ui@0.5.0
  - @mts241alikhlash/web-shared@0.3.1
  - @mts241alikhlash/platform@0.2.10

## 0.10.2

### Patch Changes

- 8a626b5: Show grades in roman numerals with a Tingkat column beside Kelas in tables, titles, breadcrumbs and exam documents.
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
  - @mts241alikhlash/web-shared@0.3.0
  - @mts241alikhlash/ui@0.4.0
  - @mts241alikhlash/platform@0.2.9

## 0.10.1

### Patch Changes

- 326a1fd: Show one error toast per failed request: `notifyError` replaces the double toast from `getIndonesianErrorMessage` and outage notifications, and identical toasts share an id.
- Updated dependencies [326a1fd]
  - @mts241alikhlash/web-shared@0.2.3
  - @mts241alikhlash/platform@0.2.8
  - @mts241alikhlash/ui@0.3.2

## 0.10.0

### Minor Changes

- cbffe8e: Offline exams: timetable before package, automatic activity status, offline scores

### Patch Changes

- 18cfb1a: Proctor pages poll less (10 s room, 30 s all rooms), pause while hidden, and load field notes in one call.

## 0.9.4

### Patch Changes

- 617217c: The session heartbeat returns the session deadline, and the student exam follows it, so a staff time extension moves the time-up lock. The time-up dialog keeps sending after a failed manual submit, finishes when the paper load answers `SESSION_LOST`, stops retrying on a lock or token gate, and closes before it leaves for the quit URL.
- 617217c: When the exam time is up the answers lock, the answer sync stops and a blocking "Waktu habis" dialog sends the exam, shows any error with "Kirim ulang", and retries on its own, also after the connection comes back.

## 0.9.3

### Patch Changes

- aaefe97: The exam committee can create and manage makeups of exams.

## 0.9.2

### Patch Changes

- 144792e: On narrow screens (iPhone with Safe Exam Browser, phone browsers) the exam sheet matches Istiqra: the question list is grouped by question type with answered counts, holds the finish and submit button, and the submit confirmation shows answered, doubtful, unanswered and unsent counts.

## 0.9.1

### Patch Changes

- 9d66ce9: Assessment UI refresh: the assessment item, grading, weight, attendance, rapor and dashboard views are reworked, with a weight list page, score notes and an academic period filter; assessment items filter by several teaching assignments and carry graded and student counts; enrollment summaries carry NISN and gender; exam grading shows the participant number.
- Updated dependencies [2746853]
  - @mts241alikhlash/web-shared@0.2.2
  - @mts241alikhlash/platform@0.2.7
  - @mts241alikhlash/ui@0.3.1

## 0.9.0

### Minor Changes

- be1132e: Standardize Istiqra exam RBAC roles and permissions: add `EXAM_ADMIN`, retire `ASSESSMENT_ADMIN` into `ACADEMIC_ADMIN`, introduce `exam-grading.read-all`, `exam-rooms.read-all`, and `exam-settings.manage`, scope teacher schedules to non-exam activities, add read-only access for `PRINCIPAL`, tighten technician/supervisor room scoping, and provide `db:reconcile-exam-roles` for production role reconciliation.

### Patch Changes

- Updated dependencies [be1132e]
  - @mts241alikhlash/ui@0.3.0
  - @mts241alikhlash/platform@0.2.6

## 0.8.11

### Patch Changes

- 77e82c9: Add a page that monitors every room at once for the proctors, print the essay answers for manual grading per day, subject, class or student, start the exam grading from the exam period list, join every group of filters in one frame, rebuild the session recovery dialog with vee-validate, write Mata Pelajaran in full across the exam pages, draw the attendance sheet borders inside the table so they print, and ignore the violation events a device queued before the last reopen or reset of its session so a reopened student is no longer locked again by the old events.
- Updated dependencies [77e82c9]
  - @mts241alikhlash/ui@0.2.4
  - @mts241alikhlash/platform@0.2.5

## 0.8.10

### Patch Changes

- e21b2ef: Use one room token for the first entry and the re-entry of a seated student, lock a wrong token for two minutes, stop short connection gaps from counting as violations, lock a session at the violation limit of its own policy, show the exam window and the running exam in the room monitor, split the monitor activity column into start, last seen and submitted, translate the session events, close Safe Exam Browser after submitting, order the room reports by day then room, center the attendance number and put the rows per page, filter and search of a phone table on one line.
- 541783c: Build the printed exam schedule from the activities of the period so subjects without a package, such as paper exams, are listed too, and let a device-bound app recover within five minutes when it lost the answer of a refresh rotation instead of revoking its session. The room monitor shows the exam that is running now for each student instead of the first exam the student sat.
- Updated dependencies [e21b2ef]
  - @mts241alikhlash/ui@0.2.3
  - @mts241alikhlash/platform@0.2.4

## 0.8.9

### Patch Changes

- dc23a2b: Print every day of the staff attendance sheets without the days overlapping each other, keep the supervisors of a day on one page with one-line names, a centered Mata Pelajaran column and a Pukul column, and show the principal and the curriculum deputy names under the signatures on every page.

## 0.8.8

### Patch Changes

- 77a3a27: Standardize the exam pages (activities by period, status dialog, policy dialog, schedules, print documents, monitoring and grading), grade every question type in the grading session with short answers scored automatically, show the participant number in the sessions, tolerate hr-service throttling with a cache, and align the shared table, card header and dialog footer.
- Updated dependencies [77a3a27]
  - @mts241alikhlash/ui@0.2.2
  - @mts241alikhlash/platform@0.2.3

## 0.8.7

### Patch Changes

- b939cc2: Wait for the letterhead image before printing the stacked attendance sheets so the letterhead no longer goes missing, load the rosters a few at a time, and show a "preparing" notice while a day is being prepared for printing.

## 0.8.6

### Patch Changes

- 067f87b: The room monitoring time card counts down to the start of a slot that has not begun, and shows that the session ended once the slot is over, instead of counting down to the end from days away.

## 0.8.5

### Patch Changes

- 4fa9fa9: Print attendance sheets from the row action at every level (day, subject, room) on the student and staff attendance pages, and print the supervisor and technician names under the signature lines of the student attendance sheet.
- 599987c: Add the Pengawas Ujian role (supervise rooms and release sessions) and take both permissions away from the Guru role, so only people given the new role can supervise exam rooms. The supervisor schedule picker now lists holders of that role.
- 4bb8539: Rework the room monitoring page into separate cards (room, summary, token and time, actions needed, notes, participants) with every participant shown at once, split activity and battery into their own columns, list silent participants under actions needed, and add a searchable participant picker for physical violation notes. The exam card shows only the room number, and the command search field is no longer tinted.
- Updated dependencies [4bb8539]
  - @mts241alikhlash/ui@0.2.1
  - @mts241alikhlash/platform@0.2.2

## 0.8.4

### Patch Changes

- 20bdd06: Wait for Safe Exam Browser to attach its API before deciding the browser is not SEB, and recognise it by its user agent.

## 0.8.3

### Patch Changes

- 19eb069: Room reports print as separate pages with the letterhead and the subject names, and the attendance sheet fits one A4 page with the subject name aligned to the signature column.

## 0.8.2

### Patch Changes

- 491c7d8: The Jadwal Ujian page lists the subject timetable (grouped by day and slot, printable) even before packages are attached, and activities carry their subject and grade names.

## 0.8.1

### Patch Changes

- 5a3c657: A partly filled last room is numbered as a smaller room, so its desks run 1 to the last student and the last row sits on the girls side instead of leaving the highest numbers empty.

## 0.8.0

### Minor Changes

- 334de86: Desk numbers snake across the full row of eight lanes (1 to 8, then 16 to 9), girls fill the left lanes and boys the right, and same class or grade neighbours are avoided across the aisle too.
- f3309b4: Create an exam activity without a package and attach one later, create empty supervisor slots per room, and print room documents without supervisor names.

### Patch Changes

- f3309b4: List only students who have no seat in any room of the event under "Siswa belum berkursi", not just the selected room.

## 0.7.1

### Patch Changes

- 88a1dbe: Route `/exam-participant-numbers` through the gateway so the Nomor Peserta page can issue and list participant numbers.

## 0.7.0

### Minor Changes

- 6d04832: The signed student, supervisor and technician attendance sheets can be uploaded as scans (PDF, JPG or PNG, up to 10 MB): student sheets per room and supervisor slot, supervisor sheets per day, technician sheets per room and day. A new upload replaces the previous file of the same scope, and the files can be listed and downloaded.
- 6d04832: Participant numbers are issued and listed per semester from a standalone page under Ujian, Persiapan, Nomor Peserta (`POST /exam-participant-numbers/issue` and `POST /exam-participant-numbers/lookup`), no longer only from an activity. Desk numbers of the seat generator now snake within each block: odd rows run left to right and even rows right to left.
- 6d04832: School-wide exam rules live in the exam policy, set per exam type in Pengaturan, Preset: late-entry tolerance and minimum time before submit (both in minutes), shuffle questions, shuffle choices and allow web access through Safe Exam Browser. The late cutoff is now the start of the paper plus the tolerance instead of the start of the exam period, the minimum submit time shown to students matches the one enforced, and a policy without the new keys falls back to the defaults. The exam period form takes dates only.
- 6d04832: Exam web gains the print pages for the room documents on one data source: participant cards, desk numbers, exam schedule, student attendance and supervisor and technician attendance, at `/exam/print/<document>`. The markup is a plain base for the layouts to come.
- 6d04832: Every Berita Acara is reachable from one page: `GET /exam-rooms/reports` lists one row per supervisor slot the caller staffs, and exam-web adds `Berita Acara` to the sidebar next to the seat list. The document drops a schedule for a class with no seat in the room, shows the room code without its letter prefix and pads a seat number to two digits, and the print button returns to wherever it was opened from.
- 6d04832: An exam period can generate its rooms and desk numbers in one action (`POST /exam-events/:id/seats/generate`, preview or apply, apply replaces the seats of the rooms in the plan only after confirmation). Girls take the left block and boys the right block of each room, desk numbers run block by block and row by row, and classrooms and grades are spread so that no neighbours share a grade or classroom where the numbers allow it. The Pembagian Kursi page replaces the automatic distribution with a Generate Kursi dialog with the rule choices, a grid preview and an apply step.
- 6d04832: Handing in a Berita Acara now means uploading the signed, scanned file (PDF, JPG or PNG, up to 10 MB, checked by its first bytes): one file per room report, required to submit, replaceable by a coordinator while the report is submitted and downloadable by whoever may view the report. The Berita Acara list submits per room, per subject or per day with a file for every room, three uploads at a time, and retries only the rooms that failed.
- 6d04832: Question import reads a vertical Word layout: sections per question type, A to E choices typed or automatic, Kunci, Abaikan harakat and Poin; the template download takes a layout and the question counts, and a count that differs from the school standard shows a warning in the preview without blocking the save.

### Patch Changes

- 6d04832: The design system settles on Inter with the `nova` control sizes (20/24/32/36 px, 24/32/36/40 px on a phone) and one type scale. `text-xs` and `text-sm` both read `--text-control` (12 px, 13 px on phones) so sidebar, breadcrumb, table and control text share one size; headings read `--text-heading-sm|heading|title|display|display-lg` (16/18/20/24/30 px); a floating label sits at `--text-label` (11 px). Radius follows the `nova` scale from `--radius` so controls and dialogs sit at 8 px and cards at 10 px, a status colour is a token (`--success`, `--warning`, `--info`, `--destructive`) with no Tailwind palette class outside the admission landing page and the kiosk, `text-control` is a utility registered in `cn` so `twMerge` keeps it, the sidebar is 17rem, tabs are an underline strip only, a card header and footer are 48 px, and the active sidebar item and breadcrumb are marked by `text-primary` alone. Dead variants are gone: `Card variant="flat"`, `CardFooter` `standard`/`thin`, `FieldLegend` `variant`, and the pill `Tabs` variant. Pages no longer set a size of their own: no `text-[Npx]`, no `font-size`, no `font-mono`, no `font-bold`. A badge is plain coloured text with an optional icon instead of a chip, a card uses `CardHeader plain` for a list page's borderless header and `p-4` padding, table surfaces read `--table-stripe`/`--table-header` so a sticky column never shows the cells under it, and spacing uses one scale (0, 0.5, 1, 1.5, 2, 3, 4, 6) checked by `check-card-overrides`.
- Updated dependencies [6d04832]
- Updated dependencies [6d04832]
  - @mts241alikhlash/web-shared@0.2.1
  - @mts241alikhlash/ui@0.2.0
  - @mts241alikhlash/platform@0.2.1

## 0.6.0

### Minor Changes

- 79e0cbe: Question import uses one table template (version 2) for Word and Excel with the teacher's NIK, subject and grade in an identity table; a preview checks the file before saving and a save is all or nothing; exam-web shows the preview and the exam service can be previewed through POST /exam-imports/preview.

## 0.5.0

### Minor Changes

- 2c689bc: exam-web is presented as Istiqra: tab title, login, header, app switcher, exam sheet and favicon carry the Istiqra name and symbol, and the SSO launcher lists it as Istiqra. The auth config takes a logoSrc so an app can show its own logo while the school wordmark stays. Every app drops the leftover Vite favicon for the school logo.

### Patch Changes

- b96d6ad: Every web app declares a light colour scheme (meta tag and `color-scheme: light` on `:root`), so a phone in dark mode no longer darkens form controls and scrollbars; dark mode is left for a later phase. The admission landing drops its template comments.
- Updated dependencies [2c689bc]
- Updated dependencies [b96d6ad]
  - @mts241alikhlash/platform@0.2.0
  - @mts241alikhlash/ui@0.1.3

## 0.4.0

### Minor Changes

- a13680d: Safe Exam Browser configurations can be built in exam-web without SEB Config Tool: the server writes a plain .seb (gzip of plnd plus the gzipped plist) that opens the student exam list of the calling app, computes its Config Key with the SEB-JSON rules, stores it, and each configuration can be downloaded from the settings page.

## 0.3.2

### Patch Changes

- 0d58a39: The identity catalog now has `exam-schedules.manage`, which exam-service and exam-web already checked, so the Kegiatan menu and pages open for the roles that schedule exams. The admin-web school unit type menu checks `school-units.read`, the permission its endpoints use. Every web app opens in Indonesian whatever the browser language, as admission-web already did.

## 0.3.1

### Patch Changes

- fa71065: DataTable shows every row when pagination is hidden instead of only the first ten, so the schedule session list, seat and supervisor panels and package question list are no longer cut off.
- Updated dependencies [fa71065]
  - @mts241alikhlash/ui@0.1.2
  - @mts241alikhlash/platform@0.1.3

## 0.3.0

### Minor Changes

- ed0a2aa: Rename exam types to DAILY, ASSIGNMENT, MIDTERM, FINAL and expose server-derived category on exam contracts.
- 774a670: Adds Safe Exam Browser configuration management and a public config file endpoint to the exam service, client, and web app.
- b816247: Reworked question bank and package screens, room roster printing (participant cards and seat lists for a whole exam period), a client column in the room monitor, and a collapsed sidebar whose menu groups open as a dropdown. Button icons are spaced by the button gap only.
- 8bccfde: Camera proctoring is removed: no snapshot or camera-blocked endpoints, no camera fields on sessions and the room monitor, and no `snapshotIntervalMs` in exam policies. Deploy it together with Istiqra 0.2.0: older APKs require snapshotIntervalMs and stop loading exams.

### Patch Changes

- d587566: Use the generated service clients for API calls.
- d587566: Load grades, staff users and the letterhead through the generated academic and identity clients.
- 7554d11: Stops defaulting the room monitor meta and derives the activity status from the response dto.
- 061bc87: Floating sidebar and top bar layout, card and table restyle, and exam-web views moved to the new layout.
- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [b816247]
- Updated dependencies [061bc87]
- Updated dependencies [d587566]
- Updated dependencies [7110781]
- Updated dependencies [d587566]
  - @mts241alikhlash/ui@0.1.1
  - @mts241alikhlash/platform@0.1.2
  - @mts241alikhlash/web-shared@0.2.0

## 0.2.0

### Minor Changes

- 474bda9: Menambahkan pemilih status kegiatan pada formulir kegiatan di exam-web. Memilih status mengirim `PATCH /exam-activities/{id}` dengan `{ status }`, dan status `ACTIVE` memberi peringatan bila sekarang di luar jendela kegiatan.

### Patch Changes

- 474bda9: Menambah `POST /exam-activities/{id}/participant-numbers/issue` untuk menerbitkan ulang nomor peserta semester kegiatan secara best-effort, dan mengekspos `activityId` pada setiap jadwal agar baris jadwal bisa membuka layar status kegiatan.
- 474bda9: Memungkinkan guru dan pengawas melihat foto pengawas (galeri foto bukti kamera) pada sesi ujian atau tugas yang tidak memiliki ruangan melalui tombol Foto di halaman daftar sesi jadwal.

## 0.1.4

### Patch Changes

- e89c1f1: Memungkinkan guru dan pengawas melihat foto pengawas (galeri foto bukti kamera) pada sesi ujian atau tugas yang tidak memiliki ruangan melalui tombol Foto di halaman daftar sesi jadwal.

## 0.1.3

### Patch Changes

- 06861f5: Satu kegiatan kini menjadi induk jadwal per kelas: `exam_activities` membawa tingkat, mapel, paket, jendela, durasi, jenis token, dan kebijakan penegakan (JSON) yang disalin dari preset; jadwal per kelas dibuat otomatis lewat `POST /exam-activities`. Preset kebijakan (`UJIAN_KETAT`, `ULANGAN_KELAS`, `TUGAS`) diseed lewat migrasi, admin dapat mengubah kebijakan lewat `PATCH /exam-activities/:id/policy` (ditolak saat kegiatan ACTIVE) dan mengganti token lewat `POST /exam-activities/:id/token/rotate`. Setiap perubahan tercatat di `exam_activity_audit_logs`.

## 0.1.2

### Patch Changes

- 7d8fbab: Report the device readiness of a sitting — whether Do Not Disturb is granted, whether screen pinning is active, and whether battery optimization is off for the app — and warn on the room monitor when one of them is missing.

## 0.1.1

### Patch Changes

- 63ffb1e: Serve build files under /_app so app routes under /assets work.
- Updated dependencies [8894dbd]
  - @mts241alikhlash/platform@0.1.1
