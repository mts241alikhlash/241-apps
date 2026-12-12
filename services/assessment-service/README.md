# assessment-service

## Purpose

Owns teaching evaluation: assessment items and weights, student scores, lesson attendance, exam scores and report cards.

Port 4000 locally; database `assessment` (7 models: `AssessmentWeight`, `AssessmentItem`, `StudentScore`, `Attendance`, `ReportCard`, `ReportCardSubject`, `ExamScore`). The terms are in the [glossary](../../GLOSSARY.md).

## Depends on

- Packages: `@mts241alikhlash/nest-core` (shared infrastructure).
- Other services (HTTP, through ports and adapters in `src/platform/` or `integration/`): `academic-service`, `hr-service`, `student-service`, `presence-service`; and always identity, for token introspection and permissions.
- PostgreSQL (its own database) and, where uploads exist, the S3 bucket.

## Rules specific to this package

- Reads classrooms, semesters, teaching assignments, employees and students from other services over HTTP.
- Report card averages are served to student-service.
- The subject final score follows RDM's Nilai Rapor exactly (`calculate-subject-grades.ts`): each assessed item becomes a whole 0-100 value (`toRdmValue`), an item the class was assessed in but the student was not counts as 0, Rerata Sumatif is the rounded average of every non-ASAS item regardless of type or item weight (or, once an `ASSIGNMENT`, `PRACTICAL` or `MIDTERM` weight row exists, weighted by type and leaving out types weighted 0 or without items; `sumatifPlanOf` then picks the RDM layout: one SUM sheet per item when the type weights follow the item counts, one per type (Harian, Tugas, Praktikum, ASTS, type average rounded first) when the weighted types share equally, otherwise one `Sumatif` sheet holding the weighted average of the unrounded type averages, and Rerata Sumatif is the rounded average of those sheets so the app and RDM agree; RDM fill refuses a template whose SUM sheet count differs), SAS is the rounded ASAS average, and the final score is `round((Sumatif × w1 + SAS × w2) / (w1 + w2))`, rounding half up. `w2` is the `FINAL` row of `AssessmentWeight` and `w1` the sum of the other rows; the weight dialog stores `w1` on `DAILY`, and a class-subject with no rows weighs 1:1. Item weight is kept in the database but no longer counts.

## Gotchas

- Exam scores arrive from exam-service; a score changed after it was sent reaches here again but the report card is not updated.
- An exam score lands in the assessment item linked to its exam period by id (`exam_event_id`), so renaming a period never adds a second ASAS or ASTS item; an exam without a period falls back to its title. A sent copy shows the item's current name.

## Open work

- None recorded.
