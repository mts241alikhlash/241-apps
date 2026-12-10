---
'assessment-service': minor
'@mts241alikhlash/assessment-api': minor
'assessment-web': minor
---

Compute the subject final score the way RDM computes Nilai Rapor: every assessed item as a whole 0-100 value with an empty item counted as 0, Rerata Sumatif as the rounded average of all non-ASAS items, then Sumatif and ASAS combined with two weights and rounded half up. Weights become Sumatif and ASAS (the old per-type weights add up into Sumatif), item weight no longer counts, and a class-subject without weights weighs 1:1. Final scores, the final score PDF, the legger and report cards print whole numbers; the final score response replaces the per-type fields, `typeWeights` and `missingTypes` with `sumatif`, `sas`, `weights` and per-item `value`.
