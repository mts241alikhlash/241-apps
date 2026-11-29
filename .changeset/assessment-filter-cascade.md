---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
---

Cascading filters on every assessment list page. The web filter order is academic year, semester, grade, classroom, subject, then type where the page has one: assessment items and grading (already), weights, rapor, attendance input, attendance recap, exam scores, and the homeroom legger and rapor data pages, which previously took the classroom from the query string alone. `GET /exam-scores` takes `gradeId`, and `GET /homeroom/classrooms` lists the classes a caller is homeroom teacher of for a term.

The rapor print format is no longer named after one school's template: `persis-rapor` is now `rapor-format` (`/rapor-format/*` endpoints, `rapor_format_*` tables, the `rapor-format` feature in assessment-web, and `/pengaturan/rapor` in the menu). The format is a school setting that may change, so the code names the layer rather than the template it currently prints.
