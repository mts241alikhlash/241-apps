---
'assessment-service': minor
'assessment-web': minor
'@mts241alikhlash/assessment-api': minor
---

Subject teachers now send a subject's scores for a class to the homeroom teacher with "Kirim ke Wali Kelas" on Nilai Akhir. Each send stores a copy of the scores, items and type weights; Nilai Akhir for readers, the legger, rapor data and report card generation read the latest send, so later edits stay a draft until the next send. Editors see when the subject was last sent and whether it has unsent changes; a subject never sent shows "Belum dikirim". The migration records the current scores of every teaching assignment as an initial send so nothing disappears at deploy.
