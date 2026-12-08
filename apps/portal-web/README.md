# portal-web

## Purpose

Official public school profile website for MTs Persis 241 Al-Ikhlash (`/`, interactive landing sections, live school data, quick search, news, announcements, agenda, gallery) and the admin workspace that manages its editorial profile (`/admin/profile`, `/admin/profile/preview`) and portal content.

Dev port 5176.

## Depends on

- Packages: `@mts241alikhlash/platform`, `@mts241alikhlash/portal-api`, `@mts241alikhlash/reference-data`, `@mts241alikhlash/ui`, `@mts241alikhlash/web-shared`.
- Services (API prefixes in `api-routes.config.ts`): `identity-service`, `portal-service`.
- Sign-on through account-web; the app is registered in identity's `SSO_APPS` under key `portal` (labeled `Website Sekolah` in `account-web`).

## Rules specific to this package

- Interactive public school profile sections live in `src/features/landing/` and render strictly live/published data from `GET /portal/public/school-profile` and `GET /portal/public/search` without fabricated placeholder copy.
- `src/features/landing/api/landingApi.ts` is exempt from the `as unknown as` ban in `eslint.config.mjs`: the contract types homepage items as `PostSummaryDto | AgendaSummaryDto | AlbumSummaryDto`, but the landing feed still reads the hand-written `PostSummary`, `PublicAgendaEntry` and `PublicAlbumSummary`, which drift from it (`coverImageUrl`). The exemption goes when those types come from `components['schemas']`.
- Admin school profile editing (`/admin/profile`) and full-page draft preview (`/admin/profile/preview`) live in `src/features/school-profile/`, gated by `portal-settings.read` / `portal-settings.update`. Direct profile photo uploads use `POST /portal/school-profile/images` and do not require `files.create` or `portal-posts.read`.

## Gotchas

- A class used only inside a shared package needs the `@source` lines in `src/style.css`; without them the page renders unstyled with no build error.
- `api-routes.config.ts` drives both the dev proxy and the generated gateway; `routes:check` verifies the manifest.
- Admin draft media previews fetch `/portal/school-profile/media/:fileId` via Bearer-authenticated blob requests (`useProfileMediaUrls`) because `JwtStrategy` reads `Authorization: Bearer` headers rather than cookies.
- Root-domain cutover (`mts241alikhlash.sch.id`) is managed through `infra/deployment/lock.json` and `infra/gateway/generate.mjs` when deploying.

## Open work

- Derive the post, agenda, album and homepage types from `components['schemas']` and drop the `landingApi.ts` lint exemption.
