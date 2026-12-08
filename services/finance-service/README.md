# finance-service

## Purpose

Owns school financial accounting on a single immutable ISAK 35 double-entry ledger across Stages 1 to 3: chart of accounts (`Account`), cash accounts (`CashAccount`), funds and categories (`Fund`, `TransactionCategory`), fiscal periods (`FiscalPeriod`), document sequences (`DocumentSequence`), daily cash transactions with proof files (`CashTransaction`, `FinanceProofFile`), cash and fund transfers (`CashTransfer`, `FundTransfer`), manual/opening/reversal journals (`JournalEntry`, `JournalLine`), fee configs and concessions (`FeeType`, `FeePackage`, `FeePackageItem`, `StudentFeeConcession`), student and applicant bills (`StudentBill`, `StudentBillItem`, `StudentBillAdjustment`), counter payments (`StudentPayment`, `StudentPaymentAllocation`), portal transfer confirmations (`TransferConfirmation`, `TransferConfirmationItem`), multi-source cashier deposits (`CashierDeposit`, `CashierDepositItem`), student savings (`StudentSavingsAccount`, `StudentSavingsTransaction`), and RAPBM budget plans (`BudgetPlan`, `BudgetLine`).

Port 4200 locally; database `finance` (29 models). The terms are in the [glossary](../../GLOSSARY.md).

## Depends on

- Packages: `@mts241alikhlash/nest-core` (shared infrastructure, config, auth, permissions, audit log, time, upload limits, service client).
- Other services (HTTP, through ports and adapters in `src/platform/`):
  - `identity-service`: token introspection, audit logs, `GET /school-units/profile`.
  - `academic-service`: `GET /academic-years/active`, `GET /academic-years/list`, `GET /semesters/list`, `GET /grades`, `GET /classrooms`.
  - `student-service`: student search, user-to-student lookup, and enrollment lookups.
  - `admission-service`: applicant lookups and `GET /admission-payments/finance-export`.
  - `hr-service`: `GET /payroll/finance-export`.
- Environment variables (`src/core/config/env.validation.ts`): `DATABASE_URL`, `DIRECT_URL`, `PORT`, `TRUST_PROXY`, `SCHOOL_TIME_ZONE`, `JWT_SECRET`, `FRONTEND_URL`, `IDENTITY_SERVICE_URL`, `ACADEMIC_SERVICE_URL`, `STUDENT_SERVICE_URL`, `ADMISSION_SERVICE_URL`, `HR_SERVICE_URL`, `PROVISIONING_SERVICE_TOKEN`, `S3_ENDPOINT`, `S3_PUBLIC_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_SIGNED_URL_EXPIRY_SECONDS`.
- PostgreSQL (its own `finance` database) and the S3 bucket (`241-apps`) for transaction and payment proof files.

## Rules specific to this package

- Single-school deployment (`IDR` only, no `organizationId`). Monetary values are stored as `Decimal(15, 2)` and summed in domain logic with exact `BigInt` cents and `HALF_UP_RUPIAH` rounding.
- Accounting dates (`@db.Date`) and `YYYYMM` document periods are derived in `Asia/Jakarta` (`SCHOOL_TIME_ZONE`) using `@mts241alikhlash/nest-core/time`.
- Every `JournalLine` referencing a `CashAccount` COA account must carry a non-null `fundId` so total physical cash balances always equal total fund cash balances.
- Posted `JournalEntry` rows are immutable; corrections create a `REVERSAL` entry on an `OPEN` fiscal period through dedicated void/reverse endpoints.
- Proof uploads accept only `PDF`, `JPG`, or `PNG` verified by magic bytes within `UPLOAD_LIMITS` (5 MB) and are served as attachments with `nosniff` and `no-store`.
- All `finance-*` permission codes are `EXPLICIT_ONLY` in `identity-service`; authorization checks permissions only (`@RequirePermissions` / `@RequireAnyPermission`), never role names.
- Student/applicant continuity uses `payerUserId`; payments, savings, and RAPBM budgets enforce `FOR UPDATE` row locks and PostgreSQL advisory locks under concurrent writes.
- `BudgetPlan` allows at most one `APPROVED` plan per `academicYearId` (`budget_plans_one_approved_per_year_key`); outflow approvals over budget require `confirmOverBudget: true` (`409 OVER_BUDGET_CONFIRMATION_REQUIRED`).

## Gotchas

- `journal_entries_source_ref_posted_key` is a partial unique index (`WHERE source_ref IS NOT NULL AND status = 'POSTED'`) so voided/reversed `ADMISSION_IMPORT` and `PAYROLL_IMPORT` entries can be re-posted safely.
- Negative `PAYROLL_IMPORT` adjustments default to `5101` (`OUTFLOW`) or recover to `4109` (`INFLOW`), and fail fast with `400 INVALID_PAYROLL_ALLOCATION` when a target fund lacks an active matching category.
- Savings deposit voids recompute chronological running balances inside the row-locked transaction and reject out-of-order voids that drive any intermediate balance negative (`409 INSUFFICIENT_SAVINGS_BALANCE`).
- `route-collisions.spec.ts`, `route-conflicts.spec.ts`, `no-ignored-caller.spec.ts`, and `api-response-types.spec.ts` enforce controller/route invariants across all modules.
- `CashierDepositItem` enforces single-source integrity (`BILL_PAYMENT`, `SAVINGS_DEPOSIT`, or `CASH_INFLOW`) via a SQL `CHECK` constraint and 3 partial unique indexes (`WHERE is_active = true`); voiding any source attached to a `SUBMITTED` or `RECEIVED` deposit is blocked with `409 Conflict`.

## Open work

- None; Stage 1 (ledger, fiscal periods, COA, cash accounts, funds, transactions, transfers, journals, dashboard, ISAK 35 reports), Stage 2 (fee configs, bills, counter payments, savings, `/me/finance`, arrears/savings recap reports), and Stage 3 (PPDB/payroll pull integrations, RAPBM budgets) are implemented and verified by unit and E2E suites.
