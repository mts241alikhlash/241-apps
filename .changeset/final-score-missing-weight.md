---
'assessment-service': patch
'assessment-web': patch
'@mts241alikhlash/assessment-api': patch
---

A weighted assessment type the class has already been scored in now counts as zero for a student who has no score in it, so final scores, the legger and report cards keep the full weighting instead of renormalizing over the types the student happens to have. Types nobody in the class has been scored in yet are still left out. The final score detail dialog shows such a type as "Belum ada nilai, dihitung 0".
