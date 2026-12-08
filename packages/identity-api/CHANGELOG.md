# @mts241alikhlash/identity-api

## 0.4.3

### Patch Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.

## 0.4.2

### Patch Changes

- bf812ec: Add Persuratan (correspondence-service and correspondence-web): outgoing letters with numbering, templates, signers and A4 printing, incoming letters with scan archive and dispositions. Identity gains the correspondence permissions, roles and SSO app; hr and student expose directory lookups; the launcher lists the new app; the routing manifest schema accepts it.

## 0.4.1

### Patch Changes

- 2ff0b4f: Add the ISAK 35 school finance system (finance-service and finance-web) across Stages 1 to 3, including double-entry ledger, cash transactions, transfers, financial reports, student billing, counter payments, savings, /my-finance portal, PPDB/payroll pull integrations, RAPBM budgets, and supporting identity and peer lookup endpoints.

## 0.4.0

### Minor Changes

- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.

## 0.3.1

### Patch Changes

- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.

## 0.3.0

### Minor Changes

- 8a626b5: Rate personality on Ibadah, Akhlak and Kerajinan with their descriptions, add the parent response, and drop the Bidang Kajian column while keeping sub-groups. The subject order per grade moves to the academic app. The rapor is signed by the kepala madrasah and the homeroom teacher taken from identity, academic and HR data with their NIP or NUPTK; Pengaturan Rapor keeps only the print place, print date and predicate scales.

## 0.2.0

### Minor Changes

- 6d04832: Exam events can reset the login passwords of their seated students in one action (`POST /exam-events/:id/credentials/reset`, optional `roomId`, requires `confirm: true`): identity-service gives each account a random readable password, stores only its hash, revokes its sessions and answers the new passwords once. The nest-core helper `randomReadablePassword()` provides the password.
