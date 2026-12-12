---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
'identity-service': patch
'infra': patch
---

Push a class-subject's scores sent to the homeroom teacher straight into the self-hosted RDM: teachers save their RDM account once and press the RDM push button on the final scores page; operators push a whole semester from a new RDM push page. The service logs in to RDM as the teacher, uploads the summative and final-exam templates, checks RDM's report scores against the app, and only then sends them. New permission `assessment-items.rdm-push-all`.
