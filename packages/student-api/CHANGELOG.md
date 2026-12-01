# @mts241alikhlash/student-api

## 0.4.0

### Minor Changes

- 8a626b5: Record each student's birth order, number of siblings, family status, previous school and admission date and grade. Admission enrollment copies the school history, and the academic app edits these under the student's biodata.

## 0.3.2

### Patch Changes

- 18cfb1a: The active enrollment lookup no longer resolves classroom, semester or profile names, so it makes no academic or identity calls. Student name and gender are null on that endpoint.

## 0.3.1

### Patch Changes

- 9d66ce9: Assessment UI refresh: the assessment item, grading, weight, attendance, rapor and dashboard views are reworked, with a weight list page, score notes and an academic period filter; assessment items filter by several teaching assignments and carry graded and student counts; enrollment summaries carry NISN and gender; exam grading shows the participant number.
- 2746853: RDM Excel bridge, service part: assessment items gain materi and KKTP and unique names per class and subject; a teacher fills RDM's sumatif and SAS templates from assessment scores, downloads an RDM-layout workbook for any subject and imports it back with a preview; RDM settings choose which assessment types go to sumatif and SAS; enrollment summaries carry NISN; new permissions `assessment-items.rdm`, `assessment-settings.read` and `assessment-settings.update`.

## 0.3.0

### Minor Changes

- 6d04832: The exam service serves the print pack of an exam event (`GET /exam-events/:id/print-pack`, optional `roomId`) with each room's seated students, supervisors and technician, and the student service answers bulk participant-number lookups (`POST /students/participant-numbers/lookup`).

## 0.2.0

### Minor Changes

- 474bda9: Carry the participant-number lookup and the admin issuance route in the generated client.
