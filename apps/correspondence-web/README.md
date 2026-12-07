# correspondence-web

## Purpose

241 Persuratan MTs Persis 241 Al-Ikhlash: beranda ringkasan persuratan dan konteks madrasah, fondasi pengelolaan surat keluar, surat masuk, disposisi, kategori dan template, serta pengaturan kop surat dan penandatangan.

Dev port 5183.

## Depends on

- Packages: `@mts241alikhlash/correspondence-api`, `@mts241alikhlash/identity-api`, `@mts241alikhlash/platform`, `@mts241alikhlash/ui`, `@mts241alikhlash/web-shared`.
- Services (API prefixes in `api-routes.config.ts`): `identity-service` and `correspondence-service` only.
- Sign-on through `account-web`; the app is registered in identity's `SSO_APPS` (`ssoApp: 'correspondence'`).

## Rules specific to this package

- Zero role-name branching in `src/`; visibility and route guards use `correspondence-*` permission codes only.
- `api-routes.config.ts` routes only `identity` and `correspondence` prefixes; academic and school profile lookups are proxied by `correspondence-service` (`/correspondence/lookups/*`).
- API calls go through `src/shared/api/clients.ts` (`correspondenceClient`, `identityClient` via `createServiceClient`), using contract paths and `unwrap` / `unwrapPage` / `unwrapBlob`.
- Authenticated binary assets must be fetched via `useAuthenticatedAsset` (`src/shared/api/useAuthenticatedAsset.ts`) with automatic `URL.revokeObjectURL` cleanup on change, error, and unmount.
- Sidebar labels under `menu` in `src/i18n/locales/id.ts` must stay at or below 26 characters (`scripts/check-menu-labels.spec.mjs`).
- `scripts/check-no-comments.mjs` runs in `validate`; source files contain zero code comments except explicit lint/environment directives.
- `src/style.css` includes `@source` directives for `ui`, `platform`, and `web-shared`, local `@font-face` rules for `Amiri` (`/fonts/Amiri-Regular.woff2` and `/fonts/Amiri-Bold.woff2`), and `@media print` base rules.

## Gotchas

- Arabic harakat typography uses local static font files in `public/fonts/Amiri-Regular.woff2` and `public/fonts/Amiri-Bold.woff2` so printing and PDF rendering never depend on external font CDNs.
- A utility class used only inside `@mts241alikhlash/ui`, `@mts241alikhlash/platform`, or `@mts241alikhlash/web-shared` needs its `@source` directive in `src/style.css`; verified by `scripts/tailwind-sources.spec.ts`.
- `api-routes.config.ts` drives both the Vite dev proxy and the emitted gateway routing manifest; run `pnpm --filter correspondence-web run routes:check` after prefix edits.

## Open work

- Stage 1 Tasks 9–10 add pengaturan kop/stempel/penandatangan (`/settings`), kategori & template (`/templates`), dan surat keluar (`/outgoing`, komposer & mesin cetak A4); Stage 2 adds surat masuk dan disposisi.
