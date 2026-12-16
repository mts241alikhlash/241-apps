# correspondence-web

## 0.1.5

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2
  - @mts241alikhlash/platform@0.3.5

## 0.1.4

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1
  - @mts241alikhlash/platform@0.3.4

## 0.1.3

### Patch Changes

- ab077cf: Drop the app-local `check-no-comments.mjs` copies; the root `scripts/check-comments.mjs` now uses their stricter scanner (trailing, CSS and Vue block comments) over the whole repository and runs in CI through `runtime:check`, with `pnpm run comments:check` for local use.

## 0.1.2

### Patch Changes

- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.
- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/web-shared@0.4.0
  - @mts241alikhlash/platform@0.3.3

## 0.1.1

### Patch Changes

- bf812ec: Add Persuratan (correspondence-service and correspondence-web): outgoing letters with numbering, templates, signers and A4 printing, incoming letters with scan archive and dispositions. Identity gains the correspondence permissions, roles and SSO app; hr and student expose directory lookups; the launcher lists the new app; the routing manifest schema accepts it.
- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2
  - @mts241alikhlash/platform@0.3.2
