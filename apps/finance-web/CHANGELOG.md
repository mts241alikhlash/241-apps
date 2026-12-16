# finance-web

## 0.2.4

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2
  - @mts241alikhlash/platform@0.3.5

## 0.2.3

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1
  - @mts241alikhlash/platform@0.3.4

## 0.2.2

### Patch Changes

- ab077cf: Drop the app-local `check-no-comments.mjs` copies; the root `scripts/check-comments.mjs` now uses their stricter scanner (trailing, CSS and Vue block comments) over the whole repository and runs in CI through `runtime:check`, with `pnpm run comments:check` for local use.

## 0.2.1

### Patch Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.
- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/web-shared@0.4.0
  - @mts241alikhlash/platform@0.3.3

## 0.2.0

### Minor Changes

- 675dfe6: Add transfer confirmations from parents, cashier deposits, a richer dashboard, CSV export and WhatsApp reminders to the finance app.

### Patch Changes

- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2
  - @mts241alikhlash/platform@0.3.2

## 0.1.1

### Patch Changes

- 2ff0b4f: Add the ISAK 35 school finance system (finance-service and finance-web) across Stages 1 to 3, including double-entry ledger, cash transactions, transfers, financial reports, student billing, counter payments, savings, /my-finance portal, PPDB/payroll pull integrations, RAPBM budgets, and supporting identity and peer lookup endpoints.
