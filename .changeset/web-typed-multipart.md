---
'assessment-web': patch
'finance-web': patch
'correspondence-web': patch
'exam-web': patch
'portal-web': patch
'@mts241alikhlash/web-shared': minor
'@mts241alikhlash/admission-api': patch
'@mts241alikhlash/assessment-api': patch
'@mts241alikhlash/correspondence-api': patch
'@mts241alikhlash/exam-api': patch
'@mts241alikhlash/finance-api': patch
'@mts241alikhlash/hr-api': patch
'@mts241alikhlash/identity-api': patch
'@mts241alikhlash/portal-api': patch
'@mts241alikhlash/student-api': patch
---

Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.
