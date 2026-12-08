# finance-web

## Purpose

Keuangan MTs Persis 241 Al-Ikhlash: dasbor kas, transaksi kas harian (maker-checker dan unggah bukti), pindah kas dan pos, jurnal manual serta saldo awal, pengaturan pos/akun/periode dan paket tarif, tagihan dan tunggakan, pembayaran loket serta kuitansi, tabungan santri, portal `/my-finance`, tarik PPDB dan gaji, anggaran RAPBM dan realisasi berbasis kas, serta laporan keuangan ISAK 35 dan ekspor Excel.

Dev port 5182.

## Depends on

- Packages: `@mts241alikhlash/finance-api`, `@mts241alikhlash/identity-api`, `@mts241alikhlash/platform`, `@mts241alikhlash/ui`, `@mts241alikhlash/web-shared`.
- Services (API prefixes in `api-routes.config.ts`): `identity-service` and `finance-service` only.
- Sign-on through `account-web`; the app is registered in identity's `SSO_APPS` (`ssoApp: 'finance'`).

## Rules specific to this package

- Zero role-name branching (`TREASURER`, `FINANCE_STAFF`, `PRINCIPAL`, `SUPER_ADMIN`) in `src/`; visibility and guards use `finance-*` permission codes only (`src/__tests__/no-role-name-branching.spec.ts`).
- `api-routes.config.ts` routes only `identity` and `finance` prefixes; academic, student, and admission lookups are proxied by `finance-service` (`/finance-references/*`) so finance roles never trigger peer SSO app grants.
- API calls go through `src/shared/api/clients.ts` (`financeClient`, `identityClient` via `createServiceClient`), using contract paths and `unwrap*` with zero direct axios calls.
- Sidebar labels under `menu` in `src/i18n/locales/id.ts` must stay at or below 26 characters (`scripts/check-menu-labels.spec.mjs`).
- `scripts/check-no-comments.mjs` runs in `validate`; source files contain zero code comments except explicit lint/environment directives.
- `src/style.css` includes `@source` paths for `ui`, `platform`, and `web-shared`, plus `@media print` rules (`.no-print`, `@page`, white print background).
- Routes (`src/features/`): `/` (dasbor dengan penerimaan harian, grafik arus kas bulanan, piutang aktif vs alumni, dan rekap kegiatan per kelas), `/transactions`, `/transactions/new`, `/approvals`, `/transfers`, `/bills`, `/bills/:id`, `/payments`, `/payments/new`, `/transfer-confirmations`, `/deposits`, `/savings`, `/savings/:userId`, `/my-finance`, `/journals`, `/budgets`, `/budgets/:id`, `/integrations`, `/fee-configs`, `/reports/cashbook`, `/reports/fund-cashbook`, `/reports/accounting` (Buku Besar, Neraca Saldo, Aktivitas ISAK 35, Neraca ISAK 35, Arus Kas), `/reports/arrears`, `/reports/savings`, `/settings/funds`, `/settings/accounts`, `/settings/periods`, dan `/profile`.

## Gotchas

- A utility class used only inside `@mts241alikhlash/ui`, `@mts241alikhlash/platform`, or `@mts241alikhlash/web-shared` needs its `@source` directive in `src/style.css`; verified by `scripts/tailwind-sources.spec.ts`.
- `api-routes.config.ts` drives both the Vite dev proxy and the emitted gateway routing manifest; run `pnpm --filter finance-web run routes:check` after prefix edits.
- Identity's `/school-units/letterhead` endpoint only requires `JwtAuthGuard` (no `school-units.read` permission needed).

## Open work

- None; Stage 1 (dasbor, pengaturan, transaksi kas, transfer, jurnal, laporan ISAK 35), Stage 2 (paket tarif, tagihan, pembayaran loket, tabungan santri, laporan tunggakan dan rekap tabungan, `/my-finance`), and Stage 3 (tarik PPDB/gaji, anggaran RAPBM dengan konfirmasi melebihi pagu dan cetak realisasi) sudah diimplementasikan dan diverifikasi melalui test view/component.
