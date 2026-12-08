# @mts241alikhlash/admission-api

## 0.1.2

### Patch Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.

## 0.1.1

### Patch Changes

- 2ff0b4f: Add the ISAK 35 school finance system (finance-service and finance-web) across Stages 1 to 3, including double-entry ledger, cash transactions, transfers, financial reports, student billing, counter payments, savings, /my-finance portal, PPDB/payroll pull integrations, RAPBM budgets, and supporting identity and peer lookup endpoints.
