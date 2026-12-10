---
'exam-web': patch
'academic-web': patch
'exam-service': patch
'academic-service': patch
'@mts241alikhlash/exam-api': patch
---

Use the school's own names for the semester assessments: ASTS (Asesmen Sumatif Tengah Semester) for `MIDTERM` and ASAS (Asesmen Sumatif Akhir Semester) for `FINAL`, replacing UTS/UAS and Penilaian Tengah/Akhir Semester in labels, error messages, calendar seeds and docs. Printed exam documents now take their title from the exam period's type and their semester line from the period's semester instead of a fixed "ASAS, Semester Ganjil 2026/2027" header; offline schedule rows carry `examType` and `semesterId`, and the room monitor carries the room's `eventId`, so the score sheet and the room report can build that header.
