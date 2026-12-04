# portal-service

## Purpose

Owns the public school website for MTs Persis 241 Al-Ikhlash (school profile editorial draft/publish state, posts, gallery, agenda, pages, navigation, homepage sections, and public search), aggregates live school snapshots over HTTP, and serves the portal single-page app.

Port 3600 locally; database `portal` (16 models: `FileCategory`, `File`, `Post`, `PostSlugHistory`, `PostCategory`, `PostTag`, `PostTagOnPost`, `GalleryAlbum`, `GalleryPhoto`, `AgendaEntry`, `PortalPage`, `PortalPageSlugHistory`, `PortalNavItem`, `PortalMediaUsage`, `PortalHomepageSection`, `PortalSchoolProfile`). The terms are in the [glossary](../../GLOSSARY.md).

## Depends on

- Packages: `@mts241alikhlash/nest-core` (shared infrastructure).
- Other services (HTTP, through ports and adapters in `src/platform/`): `identity-service` (token introspection, permissions, school unit profile, and leader display names) plus `academic-service`, `hr-service`, and `student-service` via `src/platform/school-snapshot/` (`ProvisioningTokenGuard`) for the live public school profile snapshot. Optional service URLs degrade gracefully to `null` slices when unset or unreachable.
- PostgreSQL (its own database) and, where uploads exist, the S3 bucket.

## Rules specific to this package

- Public visibility is a read-time predicate defined once per model in `*.where.ts` and composed by every public query, the homepage, the sitemap and media authorization. It is never a stored flag.
- Portal announcements and agenda are separate from academic announcements and events: different tables, lifecycles and permissions.
- `PortalSchoolProfile` stores a singleton `'default'` row with independent `published` and `draft` JSON payloads; public `GET /portal/public/school-profile` never leaks draft content or private staff/student PII, and unfilled optional editorial fields stay `null`.
- Draft-referenced `fileId`s are tracked in `PortalMediaUsage` (`MediaUsageKind.PROFILE`) so `PortalFileUsageChecker` blocks deleting files still used by a draft or published profile; admin preview fetches draft media through `GET /portal/school-profile/media/:fileId`.

## Gotchas

- `PortalHtmlController` answers `GET *` with `index.html` and per-path metadata injected, because social crawlers do not run JavaScript; do not remove it.
- `test/portal-public-visibility.e2e-spec.ts` is the database-backed sweep for visibility leaks and needs a real Postgres.
- Live school snapshot aggregation caches responses for `SCHOOL_SNAPSHOT_CACHE_TTL_MS` (default 5 min) with a 1-hour stale-if-error fallback and `SCHOOL_SNAPSHOT_TIMEOUT_MS` per upstream call.
- Production root-domain cutover (`mts241alikhlash.sch.id`) requires updating `infra/deployment/lock.json`, regenerating `infra/gateway/nginx*.conf` via `infra/gateway/generate.mjs`, and updating `SSO_APPS` in `identity-service` before deploying.

## Open work

- None recorded.
