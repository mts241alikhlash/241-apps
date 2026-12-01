# @mts241alikhlash/web-shared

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
