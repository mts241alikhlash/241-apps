# portal-web

## 0.2.4

### Patch Changes

- Updated dependencies [2e7d372]
  - @mts241alikhlash/ui@0.7.2
  - @mts241alikhlash/platform@0.3.5
  - @mts241alikhlash/reference-data@0.1.19

## 0.2.3

### Patch Changes

- Updated dependencies [ba1e65b]
  - @mts241alikhlash/ui@0.7.1
  - @mts241alikhlash/web-shared@0.4.1
  - @mts241alikhlash/platform@0.3.4
  - @mts241alikhlash/reference-data@0.1.18

## 0.2.2

### Patch Changes

- d66ebae: Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.
- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.
- Updated dependencies [d66ebae]
- Updated dependencies [f40cbb9]
  - @mts241alikhlash/ui@0.7.0
  - @mts241alikhlash/portal-api@0.2.1
  - @mts241alikhlash/web-shared@0.4.0
  - @mts241alikhlash/platform@0.3.3
  - @mts241alikhlash/reference-data@0.1.17

## 0.2.1

### Patch Changes

- Updated dependencies [675dfe6]
  - @mts241alikhlash/ui@0.6.2
  - @mts241alikhlash/platform@0.3.2
  - @mts241alikhlash/reference-data@0.1.16

## 0.2.0

### Minor Changes

- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.

### Patch Changes

- Updated dependencies [82a24df]
  - @mts241alikhlash/portal-api@0.2.0

## 0.1.17

### Patch Changes

- 51394c9: Fix findings from the assessment-web walkthrough. The student enrollment list returns each student's NIS, so Input Presensi shows it instead of "-". Final scores keep Nilai Akhir and Predikat pinned beside Ketuntasan on laptop widths. A table toolbar wraps the search box to its own line when the filters fill the row. Assessment filters and the homeroom student picker no longer clear when the selected option is picked again (`AppCombobox` gains `clearable`, on by default). Grades in Input Presensi sort by level, Legger shows decimals with a comma, the extracurricular page asks for an extracurricular before saying it has no members, attendance pages are titled Presensi like the menu, the weights page counts "mata pelajaran", "tingkat" and "kelas", the sidebar toggle reads "Ciutkan menu"/"Lebarkan menu", and the dashboard no longer repeats a class code as its name.
- Updated dependencies [51394c9]
  - @mts241alikhlash/ui@0.6.1
  - @mts241alikhlash/platform@0.3.1
  - @mts241alikhlash/reference-data@0.1.15

## 0.1.16

### Patch Changes

- 0ad752f: Listing report cards no longer creates or recalculates them. The Rapor page asks for a recalculation of the chosen class first, and only for users who may create report cards; TU Administrasi and Waka Kurikulum now get that permission by default.
  
  Forms validate with zod 4 through `toTypedSchema` from `@mts241alikhlash/ui/form`, which reads any Standard Schema, so `@vee-validate/zod` and zod 3 are gone. The forms that still checked fields by hand now validate the same way: the gate and card dialogs, manual presence and corrections, leave requests (which can now pick dates after today), extracurricular schedules (an end before the start is refused), Safe Exam Browser configurations, new exam packages, policy presets (which share one range schema with the activity policy dialog), staff sign-in, loans and unit edits. Patched transitive dependencies (cross-spawn, terser, effect, glob, minimatch) are pinned through pnpm overrides.
  
  The staff sign-in page of 241 Akun now uses the platform login page that PPDB uses, without Google sign-in and without the staff link; `LoginView` takes `google`, `staffLink` and a custom `submit`.
  
  The 241 Akun home is a full-width launcher: a slim header with the 241 Apps logo and the account menu, a greeting panel with the Gregorian and Hijri dates, the time, the three nearest school activities from the portal and a link to the profile, and app tiles grouped by category with search and category tabs. Account now routes `/portal/public` to the portal service for those activities.
- Updated dependencies [0ad752f]
  - @mts241alikhlash/ui@0.6.0
  - @mts241alikhlash/platform@0.3.0
  - @mts241alikhlash/reference-data@0.1.14

## 0.1.15

### Patch Changes

- 65755c7: Table headers can be clicked to sort the rows (ascending, descending, back to the given order) for tables that hold all their rows; server-paged tables stay unsorted unless the page controls the sort. The exam grading lists sort by any column and show a Status column (Selesai, Sebagian, Belum dinilai). Tables that held their own page slices now hand every row to the table, and a lint rule rejects slicing a page in a component.
- Updated dependencies [65755c7]
- Updated dependencies [65755c7]
  - @mts241alikhlash/ui@0.5.0
  - @mts241alikhlash/web-shared@0.3.1
  - @mts241alikhlash/platform@0.2.10
  - @mts241alikhlash/reference-data@0.1.13

## 0.1.14

### Patch Changes

- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
- Updated dependencies [8a626b5]
  - @mts241alikhlash/web-shared@0.3.0
  - @mts241alikhlash/ui@0.4.0
  - @mts241alikhlash/platform@0.2.9
  - @mts241alikhlash/reference-data@0.1.12

## 0.1.13

### Patch Changes

- 326a1fd: Show one error toast per failed request: `notifyError` replaces the double toast from `getIndonesianErrorMessage` and outage notifications, and identical toasts share an id.
- Updated dependencies [326a1fd]
  - @mts241alikhlash/web-shared@0.2.3
  - @mts241alikhlash/platform@0.2.8
  - @mts241alikhlash/ui@0.3.2
  - @mts241alikhlash/reference-data@0.1.11

## 0.1.12

### Patch Changes

- Updated dependencies [2746853]
  - @mts241alikhlash/web-shared@0.2.2
  - @mts241alikhlash/platform@0.2.7
  - @mts241alikhlash/ui@0.3.1
  - @mts241alikhlash/reference-data@0.1.10

## 0.1.11

### Patch Changes

- Updated dependencies [be1132e]
  - @mts241alikhlash/ui@0.3.0
  - @mts241alikhlash/platform@0.2.6
  - @mts241alikhlash/reference-data@0.1.9

## 0.1.10

### Patch Changes

- Updated dependencies [77e82c9]
  - @mts241alikhlash/ui@0.2.4
  - @mts241alikhlash/platform@0.2.5
  - @mts241alikhlash/reference-data@0.1.8

## 0.1.9

### Patch Changes

- Updated dependencies [e21b2ef]
  - @mts241alikhlash/ui@0.2.3
  - @mts241alikhlash/platform@0.2.4
  - @mts241alikhlash/reference-data@0.1.7

## 0.1.8

### Patch Changes

- Updated dependencies [77a3a27]
  - @mts241alikhlash/ui@0.2.2
  - @mts241alikhlash/platform@0.2.3
  - @mts241alikhlash/reference-data@0.1.6

## 0.1.7

### Patch Changes

- Updated dependencies [4bb8539]
  - @mts241alikhlash/ui@0.2.1
  - @mts241alikhlash/platform@0.2.2
  - @mts241alikhlash/reference-data@0.1.5

## 0.1.6

### Patch Changes

- 6d04832: The design system settles on Inter with the `nova` control sizes (20/24/32/36 px, 24/32/36/40 px on a phone) and one type scale. `text-xs` and `text-sm` both read `--text-control` (12 px, 13 px on phones) so sidebar, breadcrumb, table and control text share one size; headings read `--text-heading-sm|heading|title|display|display-lg` (16/18/20/24/30 px); a floating label sits at `--text-label` (11 px). Radius follows the `nova` scale from `--radius` so controls and dialogs sit at 8 px and cards at 10 px, a status colour is a token (`--success`, `--warning`, `--info`, `--destructive`) with no Tailwind palette class outside the admission landing page and the kiosk, `text-control` is a utility registered in `cn` so `twMerge` keeps it, the sidebar is 17rem, tabs are an underline strip only, a card header and footer are 48 px, and the active sidebar item and breadcrumb are marked by `text-primary` alone. Dead variants are gone: `Card variant="flat"`, `CardFooter` `standard`/`thin`, `FieldLegend` `variant`, and the pill `Tabs` variant. Pages no longer set a size of their own: no `text-[Npx]`, no `font-size`, no `font-mono`, no `font-bold`. A badge is plain coloured text with an optional icon instead of a chip, a card uses `CardHeader plain` for a list page's borderless header and `p-4` padding, table surfaces read `--table-stripe`/`--table-header` so a sticky column never shows the cells under it, and spacing uses one scale (0, 0.5, 1, 1.5, 2, 3, 4, 6) checked by `check-card-overrides`.
- Updated dependencies [6d04832]
- Updated dependencies [6d04832]
  - @mts241alikhlash/web-shared@0.2.1
  - @mts241alikhlash/reference-data@0.1.4
  - @mts241alikhlash/ui@0.2.0
  - @mts241alikhlash/platform@0.2.1

## 0.1.5

### Patch Changes

- b96d6ad: Every web app declares a light colour scheme (meta tag and `color-scheme: light` on `:root`), so a phone in dark mode no longer darkens form controls and scrollbars; dark mode is left for a later phase. The admission landing drops its template comments.
- Updated dependencies [2c689bc]
- Updated dependencies [b96d6ad]
  - @mts241alikhlash/platform@0.2.0
  - @mts241alikhlash/ui@0.1.3
  - @mts241alikhlash/reference-data@0.1.3

## 0.1.4

### Patch Changes

- 0d58a39: The identity catalog now has `exam-schedules.manage`, which exam-service and exam-web already checked, so the Kegiatan menu and pages open for the roles that schedule exams. The admin-web school unit type menu checks `school-units.read`, the permission its endpoints use. Every web app opens in Indonesian whatever the browser language, as admission-web already did.

## 0.1.3

### Patch Changes

- Updated dependencies [fa71065]
  - @mts241alikhlash/ui@0.1.2
  - @mts241alikhlash/platform@0.1.3
  - @mts241alikhlash/reference-data@0.1.2

## 0.1.2

### Patch Changes

- 7110781: Lint runs one type-aware ESLint config; `lint:strict` and `eslint.typecheck.config.mjs` are gone.
- Updated dependencies [b816247]
- Updated dependencies [061bc87]
- Updated dependencies [d587566]
- Updated dependencies [7110781]
- Updated dependencies [d587566]
  - @mts241alikhlash/ui@0.1.1
  - @mts241alikhlash/platform@0.1.2
  - @mts241alikhlash/web-shared@0.2.0
  - @mts241alikhlash/reference-data@0.1.1

## 0.1.1

### Patch Changes

- 63ffb1e: Serve build files under /_app so app routes under /assets work.
- Updated dependencies [8894dbd]
  - @mts241alikhlash/platform@0.1.1
  - @mts241alikhlash/reference-data@0.1.0
