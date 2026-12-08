---
'@mts241alikhlash/eslint-config': minor
'@mts241alikhlash/ui': minor
'@mts241alikhlash/portal-api': patch
'portal-service': patch
'admission-web': patch
'exam-web': patch
'portal-web': patch
---

Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.
