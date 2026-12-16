# @mts241alikhlash/platform

## 0.3.5

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2

## 0.3.4

### Patch Changes

- ba1e65b: Port the RDM-style assessment UI and backend workflow: dynamic Tugas Utama and Tugas Tambahan sidebar navigation, class teaching tabs with score submission and bulk fill, classroom score lock/unlock tied to report card publishing, cocurricular submission workflow, 60:40 default final score weights, adjustedScore preservation for exam items, and enriched teacher, curriculum, competency, gender, and birth place/date metadata.
- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1

## 0.3.3

### Patch Changes

- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/web-shared@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2

## 0.3.1

### Patch Changes

- Updated dependencies [51394c9]
  - @mts241alikhlash/ui@0.6.1

## 0.3.0

### Minor Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.

### Patch Changes

- Updated dependencies [0ad752f]
  - @mts241alikhlash/ui@0.6.0

## 0.2.10

### Patch Changes

- 65755c7: Rapor printing reads the school identity from the academic settings and prints the cover, identity, rekap and score pages; a published rapor keeps a frozen snapshot, and a whole class can be published or unpublished at once. Kokurikuler gets its own activities, scores and roles (Guru and Koordinator Kokurikuler) and prints between Kepribadian and Ekstrakurikuler, with the Kokurikuler and Ekstrakurikuler scores in words. The parent response field and the manual rank are gone from the homeroom data and the report card update. Assessment items carry an optional date, the exam score list returns the student gender, and the Daftar Tugas, Butir Penilaian, Impor/Ekspor Nilai, Nilai Ekstrakurikuler and Nilai Ujian pages are one page with chained filters instead of a drill-down.
- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/ui@0.5.0
  - @mts241alikhlash/web-shared@0.3.1

## 0.2.9

### Patch Changes

- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
  - @mts241alikhlash/web-shared@0.3.0
  - @mts241alikhlash/ui@0.4.0

## 0.2.8

### Patch Changes

- 326a1fd: Show one error toast per failed request: `notifyError` replaces the double toast from `getIndonesianErrorMessage` and outage notifications, and identical toasts share an id.
- Updated dependencies [326a1fd]
  - @mts241alikhlash/web-shared@0.2.3
  - @mts241alikhlash/ui@0.3.2

## 0.2.7

### Patch Changes

- Updated dependencies [2746853]
  - @mts241alikhlash/web-shared@0.2.2
  - @mts241alikhlash/ui@0.3.1

## 0.2.6

### Patch Changes

- Updated dependencies [be1132e]
  - @mts241alikhlash/ui@0.3.0

## 0.2.5

### Patch Changes

- Updated dependencies [77e82c9]
  - @mts241alikhlash/ui@0.2.4

## 0.2.4

### Patch Changes

- Updated dependencies [e21b2ef]
  - @mts241alikhlash/ui@0.2.3

## 0.2.3

### Patch Changes

- Updated dependencies [77a3a27]
  - @mts241alikhlash/ui@0.2.2

## 0.2.2

### Patch Changes

- Updated dependencies [4bb8539]
  - @mts241alikhlash/ui@0.2.1

## 0.2.1

### Patch Changes

- 6d04832: The design system settles on Inter with the `nova` control sizes (20/24/32/36 px, 24/32/36/40 px on a phone) and one type scale. `text-xs` and `text-sm` both read `--text-control` (12 px, 13 px on phones) so sidebar, breadcrumb, table and control text share one size; headings read `--text-heading-sm|heading|title|display|display-lg` (16/18/20/24/30 px); a floating label sits at `--text-label` (11 px). Radius follows the `nova` scale from `--radius` so controls and dialogs sit at 8 px and cards at 10 px, a status colour is a token (`--success`, `--warning`, `--info`, `--destructive`) with no Tailwind palette class outside the admission landing page and the kiosk, `text-control` is a utility registered in `cn` so `twMerge` keeps it, the sidebar is 17rem, tabs are an underline strip only, a card header and footer are 48 px, and the active sidebar item and breadcrumb are marked by `text-primary` alone. Dead variants are gone: `Card variant="flat"`, `CardFooter` `standard`/`thin`, `FieldLegend` `variant`, and the pill `Tabs` variant. Pages no longer set a size of their own: no `text-[Npx]`, no `font-size`, no `font-mono`, no `font-bold`. A badge is plain coloured text with an optional icon instead of a chip, a card uses `CardHeader plain` for a list page's borderless header and `p-4` padding, table surfaces read `--table-stripe`/`--table-header` so a sticky column never shows the cells under it, and spacing uses one scale (0, 0.5, 1, 1.5, 2, 3, 4, 6) checked by `check-card-overrides`.
- Updated dependencies [6d04832]
- Updated dependencies [6d04832]
  - @mts241alikhlash/web-shared@0.2.1
  - @mts241alikhlash/ui@0.2.0

## 0.2.0

### Minor Changes

- 2c689bc: exam-web is presented as Istiqra: tab title, login, header, app switcher, exam sheet and favicon carry the Istiqra name and symbol, and the SSO launcher lists it as Istiqra. The auth config takes a logoSrc so an app can show its own logo while the school wordmark stays. Every app drops the leftover Vite favicon for the school logo.

### Patch Changes

- Updated dependencies [b96d6ad]
  - @mts241alikhlash/ui@0.1.3

## 0.1.3

### Patch Changes

- Updated dependencies [fa71065]
  - @mts241alikhlash/ui@0.1.2

## 0.1.2

### Patch Changes

- b816247: Reworked question bank and package screens, room roster printing (participant cards and seat lists for a whole exam period), a client column in the room monitor, and a collapsed sidebar whose menu groups open as a dropdown. Button icons are spaced by the button gap only.
- 061bc87: Floating sidebar and top bar layout, card and table restyle, and exam-web views moved to the new layout.
- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [b816247]
- Updated dependencies [061bc87]
- Updated dependencies [d587566]
- Updated dependencies [d587566]
  - @mts241alikhlash/ui@0.1.1
  - @mts241alikhlash/web-shared@0.2.0

## 0.1.1

### Patch Changes

- 8894dbd: Drop the shared dashboard that called a missing endpoint.
