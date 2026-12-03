---
'exam-service': patch
'@mts241alikhlash/exam-api': patch
'exam-web': patch
'assessment-web': patch
---

The grading student list of an exam now lists every student enrolled in the class. A student who has not sat the exam or its makeup has a row with no session, a score of 0 and the status "Belum mengerjakan" or "Belum ikut susulan". The exam scores page in assessment-web also lists every student of the class, with 0 and "Belum ada nilai" for those without a sent score.
