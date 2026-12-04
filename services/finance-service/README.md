# finance-service

## Purpose

Owns school financial accounting on a single immutable ISAK 35 double-entry ledger: chart of accounts, cash accounts, funds and categories, fiscal periods, daily cash transactions with proof files, cash and fund transfers, opening balances, manual/adjustment journals, and financial reports.

Port 4200 locally; database `finance` (12 Stage 1 models: `Account`, `CashAccount`, `Fund`, `TransactionCategory`, `FiscalPeriod`, `DocumentSequence`, `JournalEntry`, `JournalLine`, `FinanceProofFile`, `CashTransaction`, `CashTransfer`, `FundTransfer`). The terms are in the [glossary](../../GLOSSARY.md).

## Depends on

- Packages: `@mts241alikhlash/nest-core` (shared infrastructure, config, auth, permissions, audit log, time, upload limits, service client).
- Other services (HTTP, through ports and adapters in `src/platform/`): `identity-service` (token introspection, audit logs, `GET /school-units/profile`), `academic-service` (`GET /academic-years/active`, `GET /academic-years/list`, `GET /semesters/list`).
- PostgreSQL (its own `finance` database) and the S3 bucket (`241-apps`) for transaction proof files.

## Rules specific to this package

- Single-school deployment (`IDR` only, no `organizationId`). Monetary values are stored as `Decimal(15, 2)` and summed in domain logic with exact `BigInt` cents and `HALF_UP_RUPIAH` rounding.
- Accounting dates (`@db.Date`) and `YYYYMM` document periods are derived in `Asia/Jakarta` (`SCHOOL_TIME_ZONE`) using `@mts241alikhlash/nest-core/time`.
- Every `JournalLine` referencing a `CashAccount` COA account must carry a non-null `fundId` so total physical cash balances always equal total fund cash balances.
- Posted `JournalEntry` rows are immutable; corrections create a `REVERSAL` entry on an `OPEN` fiscal period.
- Proof uploads accept only `PDF`, `JPG`, or `PNG` verified by magic bytes within `UPLOAD_LIMITS` (5 MB) and are served as attachments with `nosniff` and `no-store`.
- All `finance-*` permission codes are `EXPLICIT_ONLY` in `identity-service`; authorization checks permissions only (`@RequirePermissions`), never role names.

## Gotchas

- `journal_entries_source_ref_posted_key` is a partial unique index (`WHERE source_ref IS NOT NULL AND status = 'POSTED'`) so voided/reversed imports can be re-posted safely.
- `route-collisions.spec.ts`, `route-conflicts.spec.ts`, `no-ignored-caller.spec.ts`, and `api-response-types.spec.ts` enforce non-zero controller/route floors across all Stage 1 controllers.

## Open work

- Stage 1 business modules (ledger, fiscal periods, COA, cash accounts, funds, transactions, transfers, journals, dashboard, reports) are implemented and covered by `test/finance-stage1.e2e-spec.ts`.
- Student billing, installments, savings, admission/payroll pulls, and RAPBM budgets belong to Stages 2–3.
