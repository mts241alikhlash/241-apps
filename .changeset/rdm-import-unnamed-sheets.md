---
'assessment-service': patch
'@mts241alikhlash/assessment-api': patch
'assessment-web': patch
---

RDM import no longer skips a sheet whose name cell (B2) is empty. Workbooks exported from RDM often fill only the material, so every sheet was skipped and nothing was imported. Such a sheet is now imported under its sheet name (SUM 1, SUM 2, ...), with its material. A KKTP written the RDM way, as text with a comparison sign and a pass note such as `> 70 (...)`, is read as 70 instead of being skipped as invalid. The import preview shows each sheet's material under its name, and the notice says a workbook downloaded from RDM works as well as the downloaded template.
