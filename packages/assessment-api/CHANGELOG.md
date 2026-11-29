# @mts241alikhlash/assessment-api

## 0.1.3

### Patch Changes

- e3cf667: Add the final-exam score import endpoints to the assessment client.
- 12474d3: Add the Persis rapor settings, subject layout and print endpoints to the assessment client.
- de9ad46: Homeroom pages for the class legger and rapor data, and their client endpoints.

## 0.1.2

### Patch Changes

- 9d66ce9: Assessment UI refresh: the assessment item, grading, weight, attendance, rapor and dashboard views are reworked, with a weight list page, score notes and an academic period filter; assessment items filter by several teaching assignments and carry graded and student counts; enrollment summaries carry NISN and gender; exam grading shows the participant number.
- 2746853: RDM Excel bridge, service part: assessment items gain materi and KKTP and unique names per class and subject; a teacher fills RDM's sumatif and SAS templates from assessment scores, downloads an RDM-layout workbook for any subject and imports it back with a preview; RDM settings choose which assessment types go to sumatif and SAS; enrollment summaries carry NISN; new permissions `assessment-items.rdm`, `assessment-settings.read` and `assessment-settings.update`.

## 0.1.1

### Patch Changes

- b3dcff7: Add the school-wide dashboard endpoint.
