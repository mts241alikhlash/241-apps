---
'exam-web': patch
'finance-web': patch
'correspondence-web': patch
---

Drop the app-local `check-no-comments.mjs` copies; the root `scripts/check-comments.mjs` now uses their stricter scanner (trailing, CSS and Vue block comments) over the whole repository and runs in CI through `runtime:check`, with `pnpm run comments:check` for local use.
