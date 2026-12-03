---
'student-service': patch
'@mts241alikhlash/student-api': patch
'@mts241alikhlash/ui': patch
'assessment-web': patch
'academic-web': patch
'account-web': patch
'admin-web': patch
'admission-web': patch
'exam-web': patch
'hr-web': patch
'inventory-web': patch
'portal-web': patch
---

Fix findings from the assessment-web walkthrough. The student enrollment list returns each student's NIS, so Input Presensi shows it instead of "-". Final scores keep Nilai Akhir and Predikat pinned beside Ketuntasan on laptop widths. A table toolbar wraps the search box to its own line when the filters fill the row. Assessment filters and the homeroom student picker no longer clear when the selected option is picked again (`AppCombobox` gains `clearable`, on by default). Grades in Input Presensi sort by level, Legger shows decimals with a comma, the extracurricular page asks for an extracurricular before saying it has no members, attendance pages are titled Presensi like the menu, the weights page counts "mata pelajaran", "tingkat" and "kelas", the sidebar toggle reads "Ciutkan menu"/"Lebarkan menu", and the dashboard no longer repeats a class code as its name.
