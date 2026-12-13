---
'assessment-web': patch
---

The dashboard no longer crashes for roles without any dashboard permission, such as an extracurricular coach: the school dashboard shows only with `dashboards.read`, and other roles see the empty dashboard instead of a failed school dashboard request.
