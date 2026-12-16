# @mts241alikhlash/reference-data

## 0.1.19

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2

## 0.1.18

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1

## 0.1.17

### Patch Changes

- Updated dependencies [d66ebae]
  - @mts241alikhlash/ui@0.7.0

## 0.1.16

### Patch Changes

- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2

## 0.1.15

### Patch Changes

- Updated dependencies [51394c9]
  - @mts241alikhlash/ui@0.6.1

## 0.1.14

### Patch Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.
- Updated dependencies [0ad752f]
  - @mts241alikhlash/ui@0.6.0

## 0.1.13

### Patch Changes

- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/ui@0.5.0

## 0.1.12

### Patch Changes

- Updated dependencies [8a626b5]
  - @mts241alikhlash/ui@0.4.0

## 0.1.11

### Patch Changes

- @mts241alikhlash/ui@0.3.2

## 0.1.10

### Patch Changes

- @mts241alikhlash/ui@0.3.1

## 0.1.9

### Patch Changes

- Updated dependencies [be1132e]
  - @mts241alikhlash/ui@0.3.0

## 0.1.8

### Patch Changes

- Updated dependencies [77e82c9]
  - @mts241alikhlash/ui@0.2.4

## 0.1.7

### Patch Changes

- Updated dependencies [e21b2ef]
  - @mts241alikhlash/ui@0.2.3

## 0.1.6

### Patch Changes

- Updated dependencies [77a3a27]
  - @mts241alikhlash/ui@0.2.2

## 0.1.5

### Patch Changes

- Updated dependencies [4bb8539]
  - @mts241alikhlash/ui@0.2.1

## 0.1.4

### Patch Changes

- 6d04832: Service outage and timeout errors are recognised by `isOutageMessage` and reported once through the shared error handler, table columns accept `truncate` and a `title` callback, and the reference data form dialog uses the shared control text size.
- Updated dependencies [6d04832]
  - @mts241alikhlash/ui@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies [b96d6ad]
  - @mts241alikhlash/ui@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [fa71065]
  - @mts241alikhlash/ui@0.1.2

## 0.1.1

### Patch Changes

- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [b816247]
- Updated dependencies [061bc87]
  - @mts241alikhlash/ui@0.1.1
