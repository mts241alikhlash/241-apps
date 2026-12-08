# AGENTS.md: correspondence-web

Read [README.md](README.md) first, then the root [AGENTS.md](../../AGENTS.md).

## Standards that apply

- [frontend](../../docs/standards/frontend.md): feature structure, shared packages, routing
- [ui](../../docs/standards/ui.md): pages, cards, fields, dialogs, tables
- [api](../../docs/standards/api.md): response envelope and generated clients
- [testing](../../docs/standards/testing.md)

## Working here

- Import shared code only through `@mts241alikhlash/platform/<feature>`, `@mts241alikhlash/ui`, and `@mts241alikhlash/web-shared`.
- Never check role names in `src/`; filter menus, routes, and actions solely via `correspondence-*` permission codes.
- Fetch binary assets through `useAuthenticatedAsset` and `unwrapBlob` so object URLs are revoked cleanly.
- Changing which service owns a prefix: edit `api-routes.config.ts`, then run `pnpm --filter correspondence-web run routes:emit` and check `routes:check`.
- Gate: `pnpm --filter correspondence-web run validate`.
