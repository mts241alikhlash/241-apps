---
'exam-service': patch
'exam-web': patch
'assessment-service': patch
---

Batch grading details of a regular exam now include the finished sessions of its makeups, each graded against its own paper, so the class score recap, grading sheet and student recap prints list makeup students with the class, marked "(Susulan)". A makeup exam with no event now syncs into the same report-card assessment item as its original instead of a separate "(Susulan)" item. A student who sat the makeup is listed once, with the makeup session, even when an unfinished session on the original exam exists.
