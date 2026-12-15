# @mts241alikhlash/web-shared

## 0.4.1

### Patch Changes

- ba1e65b: Port the RDM-style assessment UI and backend workflow: dynamic Tugas Utama and Tugas Tambahan sidebar navigation, class teaching tabs with score submission and bulk fill, classroom score lock/unlock tied to report card publishing, cocurricular submission workflow, 60:40 default final score weights, adjustedScore preservation for exam items, and enriched teacher, curriculum, competency, gender, and birth place/date metadata.

## 0.4.0

### Minor Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.

## 0.3.1

### Patch Changes

- 65755c7: Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.
- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.

## 0.3.0

### Minor Changes

- 8a626b5: Show grades in roman numerals with a Tingkat column beside Kelas in tables, titles, breadcrumbs and exam documents.

### Patch Changes

- 8a626b5: Use English page addresses and query names in the assessment app, and rename the report card endpoints to `/student-report-cards` and `/report-card-formats`. Subject predicates on the printed rapor follow the passing score, the conduct scale has four steps, and the print date uses the date picker.

## 0.2.3

### Patch Changes

- 326a1fd: Show one error toast per failed request: `notifyError` replaces the double toast from `getIndonesianErrorMessage` and outage notifications, and identical toasts share an id.

## 0.2.2

### Patch Changes

- 2746853: RDM Excel bridge, service part: assessment items gain materi and KKTP and unique names per class and subject; a teacher fills RDM's sumatif and SAS templates from assessment scores, downloads an RDM-layout workbook for any subject and imports it back with a preview; RDM settings choose which assessment types go to sumatif and SAS; enrollment summaries carry NISN; new permissions `assessment-items.rdm`, `assessment-settings.read` and `assessment-settings.update`.

## 0.2.1

### Patch Changes

- 6d04832: Service outage and timeout errors are recognised by `isOutageMessage` and reported once through the shared error handler, table columns accept `truncate` and a `title` callback, and the reference data form dialog uses the shared control text size.

## 0.2.0

### Minor Changes

- d587566: Token refresh now lives in a shared `auth-session` module so any transport can reuse the single in-flight refresh.
- d587566: Add a typed service client with shared auth and unwrap helpers.
