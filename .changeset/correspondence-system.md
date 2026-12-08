---
'correspondence-service': patch
'correspondence-web': patch
'@mts241alikhlash/correspondence-api': patch
'@mts241alikhlash/hr-api': patch
'@mts241alikhlash/identity-api': patch
'@mts241alikhlash/student-api': patch
'identity-service': patch
'hr-service': patch
'student-service': patch
'account-web': patch
'infra': patch
---

Add Persuratan (correspondence-service and correspondence-web): outgoing letters with numbering, templates, signers and A4 printing, incoming letters with scan archive and dispositions. Identity gains the correspondence permissions, roles and SSO app; hr and student expose directory lookups; the launcher lists the new app; the routing manifest schema accepts it.
