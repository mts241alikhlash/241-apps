---
'assessment-service': minor
'assessment-web': minor
'@mts241alikhlash/assessment-api': patch
---

Let a class-subject split its Sumatif weight across Harian, Tugas, Praktikum and ASTS. The final score then weighs each type's average inside Sumatif, and the RDM export writes that Sumatif as a single SUM sheet so RDM's Nilai Rapor still matches. Class-subjects without the split keep averaging every item equally.
