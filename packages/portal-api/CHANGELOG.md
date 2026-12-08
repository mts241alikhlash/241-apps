# @mts241alikhlash/portal-api

## 0.2.1

### Patch Changes

- d66ebae: Refuse `as unknown as` and `as never` in web `.ts` and `.vue` files. Multi-level tables widen their columns through the new `widenColumns` helper in `@mts241alikhlash/ui`, admission writes attachment fields and landing defaults with their real types, and the portal homepage contract types its section items as post, agenda or album summaries instead of empty objects.
- f40cbb9: Type multipart uploads end to end: generated clients map `format: binary` to `Blob`, uploads send typed bodies through the new `toFormData` serializer instead of `as never`, exam scores are typed as the `{ data, total, page, limit }` body the service sends, and row-delete callbacks resolve to `void`.

## 0.2.0

### Minor Changes

- 82a24df: Turn the portal into the public school profile website. The portal service keeps an editorial school profile with draft, preview, publish and discard, protects the media it uses, and serves a cached snapshot of live school data gathered from the identity, academic, HR and student services through new internal summary endpoints, along with a public search. The portal web app gets a new public landing with the school profile sections and an admin profile editor, and the account launcher names the portal as the school website.
