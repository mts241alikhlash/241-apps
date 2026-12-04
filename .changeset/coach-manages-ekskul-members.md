---
'academic-service': minor
'identity-service': minor
'assessment-service': patch
'assessment-web': minor
'@mts241alikhlash/academic-api': patch
---

An extracurricular coach manages the members of the extracurricular they supervise from the extracurricular scores page (Manage Members button), without waiting for the coordinator. The new permission `extracurricular-members.manage` goes to the extracurricular coach role with `classrooms.read` and `enrollments.read`; academic-service lets it change only the members of an extracurricular whose supervisor is the caller. The extracurricular scores page lists a coach only the extracurriculars they supervise; the coordinator and admin still see every one.
