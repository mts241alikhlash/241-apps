# inventory-service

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

- ba5a860: Let the OpenAPI emit script run without a dev env file.
- 939f62f: Add dashboard endpoints for asset units and loans.
- b8297ff: Add an e2e suite for the dashboard endpoints.
- 8c00bf2: Derive the overdue loan day in the school time zone.
- Updated dependencies [a6602e2]
  - @mts241alikhlash/nest-core@0.1.1
