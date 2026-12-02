---
'@mts241alikhlash/ui': minor
'@mts241alikhlash/web-shared': patch
'@mts241alikhlash/eslint-config': patch
'exam-web': patch
'academic-web': patch
'account-web': patch
'admin-web': patch
'admission-web': patch
'assessment-web': patch
'hr-web': patch
'inventory-web': patch
'portal-web': patch
---

Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.
