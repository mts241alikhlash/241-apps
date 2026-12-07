# correspondence-service

## Purpose

Owns official school correspondence (`Persuratan`) for MTs Persis 241 Al-Ikhlash across Stages 1 and 2: multi-year letterhead settings and digital assets (`CorrespondenceSetting`), signer directory (`CorrespondenceSigner`), dynamic letter categories and atomic annual sequence counters (`LetterCategory`, `LetterSequenceCounter`), letter templates (`LetterTemplate`), and outgoing letters with lifecycle locking and immutable snapshots (`OutgoingLetter`).

Port 4300 locally; database `correspondence`. The terms are in the [glossary](../../GLOSSARY.md).

## Depends on

- Packages: `@mts241alikhlash/nest-core` (shared infrastructure, config, auth, permissions, audit log, time, upload limits, HTML sanitizer, service client).
- Other services (HTTP, through degraded-safe ports and adapters in `src/platform/`):
  - `identity-service`: token introspection, audit logs, `GET /school-units/profile`, `POST /profiles/batch`.
  - `academic-service`: `GET /academic-years/active`, `GET /classrooms/by-academic-year/:academicYearId`.
  - `hr-service`: `GET /employees/directory`.
  - `student-service`: `GET /students/directory?status=ACTIVE`.
- Environment variables (`src/core/config/env.validation.ts`): `DATABASE_URL`, `DIRECT_URL`, `PORT`, `TRUST_PROXY`, `SCHOOL_TIME_ZONE`, `JWT_SECRET`, `FRONTEND_URL`, `IDENTITY_SERVICE_URL`, `PROVISIONING_SERVICE_TOKEN`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (plus optional `ACADEMIC_SERVICE_URL`, `STUDENT_SERVICE_URL`, `HR_SERVICE_URL`, `S3_PUBLIC_ENDPOINT`, `S3_REGION`, `S3_SIGNED_URL_EXPIRY_SECONDS`).
- PostgreSQL (its own `correspondence` database) and the S3 bucket (`241-apps`, prefix `correspondence/...`) for letterhead assets, signer signatures, and scanned letter archives.

## Rules specific to this package

- Single-school deployment (no `organizationId`); calendar dates (`@db.Date`) and annual letter numbering years are derived in `Asia/Jakarta` (`SCHOOL_TIME_ZONE`) using `@mts241alikhlash/nest-core/time`.
- Issued letters (`ISSUED`) freeze immutable `letterheadSnapshot` and `signerSnapshot` JSON payloads; historical S3 assets referenced by any snapshot are retained when active letterhead or signer images change.
- Digital signatures and stamps require explicit `correspondence-letters.sign-digital` permission; authorization checks permissions only, never role names ([ADR 0008](../../docs/adr/0008-a-single-role-bypass.md)).
- Uploads verify magic bytes (`PDF`, `PNG`, `JPEG`, `WebP`) within `UPLOAD_LIMITS` (5 MB, 1 file) and serve files only through authenticated `StreamableFile` endpoints with `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`.

## Gotchas

- `letter_categories_code_active_key` is a partial unique index (`WHERE deleted_at IS NULL`) so soft-deleted category codes can be reused without violating uniqueness.
- `outgoing_letters_category_year_seq_key` is a partial unique index (`WHERE sequence_number IS NOT NULL`) protecting against duplicate allocated sequence numbers while leaving unnumbered `DRAFT` rows unconstrained.
- Run `pnpm --filter correspondence-service run prisma:generate` after `pnpm install` in a fresh checkout before running `typecheck` or `test`.

## Open work

- Feature modules (`setting`, `signer`, `category`, `template`, `outgoing-letter`, `lookup`, `dashboard`) and Stage 2 (`incoming-letter`, `disposition`) will be built on top of this foundation.
