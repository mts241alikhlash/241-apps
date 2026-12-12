---
'assessment-service': patch
---

Fix the RDM push for class-subjects without summative components in RDM: an item without material now sends its name as material, since RDM drops summative sheets with an empty material. The push also matches RDM report rows by NISN as well as NIS, stops when a student is missing from RDM's report or when RDM stores fewer sheets than uploaded.
