# @mts241alikhlash/ui

## 0.7.2

### Patch Changes

- 2e7d372: Add Sikap Siswa and Legger homeroom views under Wali Kelas, wire Impor / Ekspor Excel and Kirim ke RDM into Guru Pengampu, add RDM account configuration to Konfigurasi RDM, switch Daftar Kelas Mengajar to table view with cascading class filters, fix sticky card footers and centered dialog rendering, scope legacy assessment sidebar menus to admin/coordinator permissions, include Jumlah/Rata-rata/Peringkat and centered Kepala Madrasah signature in Cetak Rapor, and standardize signer numbers to NIP only.

## 0.7.1

### Patch Changes

- ba1e65b: Port the RDM-style assessment UI and backend workflow: dynamic Tugas Utama and Tugas Tambahan sidebar navigation, class teaching tabs with score submission and bulk fill, classroom score lock/unlock tied to report card publishing, cocurricular submission workflow, 60:40 default final score weights, adjustedScore preservation for exam items, and enriched teacher, curriculum, competency, gender, and birth place/date metadata.
- Updated dependencies [ba1e65b]
  - @mts241alikhlash/web-shared@0.4.1

## 0.7.0

### Minor Changes

- d66ebae: Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.

### Patch Changes

- Updated dependencies [f40cbb9]
  - @mts241alikhlash/web-shared@0.4.0

## 0.6.2

### Patch Changes

- 675dfe6: Add transfer confirmations from parents, cashier deposits, a richer dashboard, CSV export and WhatsApp reminders to the finance app.

## 0.6.1

### Patch Changes

- 51394c9: Fix findings from the assessment-web walkthrough. The student enrollment list returns each student's NIS, so Input Presensi shows it instead of "-". Final scores keep Nilai Akhir and Predikat pinned beside Ketuntasan on laptop widths. A table toolbar wraps the search box to its own line when the filters fill the row. Assessment filters and the homeroom student picker no longer clear when the selected option is picked again (`AppCombobox` gains `clearable`, on by default). Grades in Input Presensi sort by level, Legger shows decimals with a comma, the extracurricular page asks for an extracurricular before saying it has no members, attendance pages are titled Presensi like the menu, the weights page counts "mata pelajaran", "tingkat" and "kelas", the sidebar toggle reads "Ciutkan menu"/"Lebarkan menu", and the dashboard no longer repeats a class code as its name.

## 0.6.0

### Minor Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.

## 0.5.0

### Minor Changes

- 65755c7: Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.

### Patch Changes

- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/web-shared@0.3.1

## 0.4.0

### Minor Changes

- 8a626b5: Data Rapor drills from grade to class to a page per student with the subject scores, a new kokurikuler description, extracurriculars, personality, absence and the homeroom note. A subject teacher can set a manual final score that replaces the calculated one. The passing score comes from the academic setting and defaults to 70. Exam scores flow into the rapor, score import and export move to their own menu pages, and the academic list pages use the standard card layout.

### Patch Changes

- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
  - @mts241alikhlash/web-shared@0.3.0

## 0.3.2

### Patch Changes

- Updated dependencies [326a1fd]
  - @mts241alikhlash/web-shared@0.2.3

## 0.3.1

### Patch Changes

- Updated dependencies [2746853]
  - @mts241alikhlash/web-shared@0.2.2

## 0.3.0

### Minor Changes

- be1132e: Add DataTable row-click support, exam score recap documents, exam-api updates, and skip throttling on internal controllers.

## 0.2.4

### Patch Changes

- 77e82c9: Add a page that monitors every room at once for the proctors, print the essay answers for manual grading per day, subject, class or student, start the exam grading from the exam period list, join every group of filters in one frame, rebuild the session recovery dialog with vee-validate, write Mata Pelajaran in full across the exam pages, draw the attendance sheet borders inside the table so they print, and ignore the violation events a device queued before the last reopen or reset of its session so a reopened student is no longer locked again by the old events.

## 0.2.3

### Patch Changes

- e21b2ef: Use one room token for the first entry and the re-entry of a seated student, lock a wrong token for two minutes, stop short connection gaps from counting as violations, lock a session at the violation limit of its own policy, show the exam window and the running exam in the room monitor, split the monitor activity column into start, last seen and submitted, translate the session events, close Safe Exam Browser after submitting, order the room reports by day then room, center the attendance number and put the rows per page, filter and search of a phone table on one line.

## 0.2.2

### Patch Changes

- 77a3a27: Standardize the exam pages (activities by period, status dialog, policy dialog, schedules, print documents, monitoring and grading), grade every question type in the grading session with short answers scored automatically, show the participant number in the sessions, tolerate hr-service throttling with a cache, and align the shared table, card header and dialog footer.

## 0.2.1

### Patch Changes

- 4bb8539: Rework the room monitoring page into separate cards (room, summary, token and time, actions needed, notes, participants) with every participant shown at once, split activity and battery into their own columns, list silent participants under actions needed, and add a searchable participant picker for physical violation notes. The exam card shows only the room number, and the command search field is no longer tinted.

## 0.2.0

### Minor Changes

- 6d04832: The design system settles on Inter with the `nova` control sizes (20/24/32/36 px, 24/32/36/40 px on a phone) and one type scale. `text-xs` and `text-sm` both read `--text-control` (12 px, 13 px on phones) so sidebar, breadcrumb, table and control text share one size; headings read `--text-heading-sm|heading|title|display|display-lg` (16/18/20/24/30 px); a floating label sits at `--text-label` (11 px). Radius follows the `nova` scale from `--radius` so controls and dialogs sit at 8 px and cards at 10 px, a status colour is a token (`--success`, `--warning`, `--info`, `--destructive`) with no Tailwind palette class outside the admission landing page and the kiosk, `text-control` is a utility registered in `cn` so `twMerge` keeps it, the sidebar is 17rem, tabs are an underline strip only, a card header and footer are 48 px, and the active sidebar item and breadcrumb are marked by `text-primary` alone. Dead variants are gone: `Card variant="flat"`, `CardFooter` `standard`/`thin`, `FieldLegend` `variant`, and the pill `Tabs` variant. Pages no longer set a size of their own: no `text-[Npx]`, no `font-size`, no `font-mono`, no `font-bold`. A badge is plain coloured text with an optional icon instead of a chip, a card uses `CardHeader plain` for a list page's borderless header and `p-4` padding, table surfaces read `--table-stripe`/`--table-header` so a sticky column never shows the cells under it, and spacing uses one scale (0, 0.5, 1, 1.5, 2, 3, 4, 6) checked by `check-card-overrides`.

### Patch Changes

- Updated dependencies [6d04832]
  - @mts241alikhlash/web-shared@0.2.1

## 0.1.3

### Patch Changes

- b96d6ad: Every web app declares a light colour scheme (meta tag and `color-scheme: light` on `:root`), so a phone in dark mode no longer darkens form controls and scrollbars; dark mode is left for a later phase. The admission landing drops its template comments.

## 0.1.2

### Patch Changes

- fa71065: DataTable shows every row when pagination is hidden instead of only the first ten, so the schedule session list, seat and supervisor panels and package question list are no longer cut off.

## 0.1.1

### Patch Changes

- b816247: Reworked question bank and package screens, room roster printing (participant cards and seat lists for a whole exam period), a client column in the room monitor, and a collapsed sidebar whose menu groups open as a dropdown. Button icons are spaced by the button gap only.
- 061bc87: Floating sidebar and top bar layout, card and table restyle, and exam-web views moved to the new layout.
- Updated dependencies [d587566]
- Updated dependencies [d587566]
  - @mts241alikhlash/web-shared@0.2.0
