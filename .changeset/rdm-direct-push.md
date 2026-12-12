---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
'identity-service': patch
---

Push a class-subject's scores sent to the homeroom teacher straight into the self-hosted RDM: teachers save their RDM account once and press Kirim ke RDM on the final-score page; operators push a whole semester from the new Kirim ke RDM page. The service logs in to RDM as the teacher, uploads the Sumatif and SAS templates, checks RDM's rapor against the app score, and only then sends it. New permission `assessment-items.rdm-push-all`.
