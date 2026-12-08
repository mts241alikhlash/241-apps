# portal-service

## 0.2.1

### Patch Changes

- d66ebae: Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.
- @mts241alikhlash/nest-core@0.2.1

## 0.2.0

### Minor Changes

- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.

## 0.1.4

### Patch Changes

- 2e4e6ea: Bound each service's Postgres pool with DATABASE_POOL_MAX and DATABASE_POOL_TIMEOUT_MS (3 s for identity, student, academic and hr; 4 s otherwise) instead of queueing forever. A pool wait timeout now answers 503 with a retry message instead of 500.
- Updated dependencies [2e4e6ea]
  - @mts241alikhlash/nest-core@0.2.1

## 0.1.3

### Patch Changes

- Updated dependencies [6d04832]
  - @mts241alikhlash/nest-core@0.2.0

## 0.1.2

### Patch Changes

- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [7110781]
  - @mts241alikhlash/nest-core@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [a6602e2]
  - @mts241alikhlash/nest-core@0.1.1
