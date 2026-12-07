---
'assessment-web': patch
---

"Kirim ke Wali Kelas" sends an empty JSON object instead of `null`, which the server rejected with a 400. A failed send or manual-score save now shows an error message instead of crashing the Nilai Akhir page.
