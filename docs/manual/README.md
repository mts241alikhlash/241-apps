# Manual

Dokumen pengguna, satu sumber HTML per manual.

| Manual      | Untuk                          | Sumber           |
| ----------- | ------------------------------ | ---------------- |
| `guru-soal` | Guru penyusun soal di exam-web | `guru-soal.html` |

Keluaran: `guru-soal.pdf`, `guru-soal.docx`, dan `guru-soal.mp4` (video narasi, 5 menit 53 detik).

## Build

```bash
cd 241-apps
python3 docs/manual/build.py
```

Menghasilkan `guru-soal.pdf` (Chrome headless, A4) dan `guru-soal.docx` (python-docx).
Butuh `google-chrome`, `pdftoppm`, `soffice` (LibreOffice), `pdftotext`, dan `python-docx`.

Build berjalan dua tahap: PDF dicetak, nomor halaman bab dibaca dari hasilnya lalu ditulis ke
daftar isi, PDF dicetak ulang; halaman 1 dipakai sebagai sampul DOCX. Karena pagination DOCX
berbeda, DOCX dibangun dua kali agar nomor halamannya sendiri yang dipakai.

## Gambar

Tangkapan layar ada di `img/`, diambil dari aplikasi yang berjalan pada locale `id`, tema terang.
Halaman penuh direkam pada lebar 1600 px; dialog dan menu direkam hanya elemennya pada skala 3x
agar tajam saat dicetak. Nama file mengikuti urutan bab.

`brand/` menyimpan logo, font DM Sans, dan `cover.png` (halaman 1 PDF, dipakai sebagai sampul DOCX).

| File                  | Layar                             |
| --------------------- | --------------------------------- |
| `01-daftar-paket.png` | Halaman Paket Soal                |
| `02-tambah-paket.png` | Dialog Tambah Paket               |
| `04-form-soal.png`    | Editor soal terisi                |
| `05-jenis-soal.png`   | Menu jenis soal                   |
| `06-simpan-soal.png`  | Dialog Simpan Soal                |
| `07-impor.png`        | Halaman Impor Soal                |
| `08-persetujuan.png`  | Persetujuan Paket                 |
| `09-tinjau-paket.png` | Tinjau Paket                      |
| `10-kembalikan.png`   | Dialog Kembalikan Paket           |
| `11-ambil-soal.png`   | Dialog Ambil Soal dari Paket Lain |
| `12-rumus.png`        | Dialog Sisipkan Rumus             |
| `13-opsi-paket.png`   | Menu Opsi pada baris paket        |
| `14-ajukan.png`       | Dialog Ajukan paket               |

Mengganti gambar: timpa file dengan nama sama, lalu build ulang.

## Video

```bash
python3 docs/manual/video.py
```

Menghasilkan `guru-soal.mp4`: 15 adegan, 1920x1080, 30 fps, narasi Bahasa Indonesia
(`id-ID-GadisNeural`). Tiap adegan = satu slide HTML + satu klip narasi; ffmpeg menahan slide
selama audionya.

Butuh `google-chrome`, `ffmpeg`, `ffprobe`, dan `edge-tts` (`pip install --user edge-tts`).
Narasi disimpan di `video-build/voice-NN.mp3`; setelah ada, render ulang tidak perlu jaringan.
Teks narasi dan slide ada di daftar `SCENES` dalam `video.py`.

## Manual Penilaian

`penilaian/` berisi 12 manual aplikasi Penilaian untuk guru mata pelajaran, wali kelas,
pembina ekstrakurikuler, dan guru kokurikuler. Satu proses per manual, satu HTML per manual,
gaya bersama di `penilaian/manual.css`. Halaman 120 x 213 mm agar nyaman dibaca di ponsel.

| Manual               | Untuk                           | Video |
| -------------------- | ------------------------------- | ----- |
| `daftar-tugas`       | Guru mata pelajaran             |       |
| `input-nilai`        | Guru mata pelajaran             | ya    |
| `impor-ekspor-nilai` | Guru mata pelajaran             |       |
| `nilai-ujian`        | Guru mata pelajaran             |       |
| `bobot-penilaian`    | Guru mata pelajaran             |       |
| `nilai-akhir`        | Guru mata pelajaran             | ya    |
| `input-kehadiran`    | Guru mata pelajaran, wali kelas |       |
| `nilai-ekskul`       | Pembina ekstrakurikuler         |       |
| `kokurikuler`        | Guru kokurikuler                |       |
| `rapor-kelas`        | Wali kelas                      | ya    |
| `leger`              | Wali kelas                      |       |
| `cetak-rapor`        | Wali kelas                      | ya    |

```bash
python3 docs/manual/penilaian/build.py [slug ...]    # PDF, Chrome headless
python3 docs/manual/penilaian/video.py [slug ...]    # MP4, adegan di penilaian/scenes.py
```

Gambar di `penilaian/img/<slug>/` diambil dari stack lokal (`node dev.mjs account assessment`)
dengan `penilaian/capture.py <slug> [file ...]`; daftar layar dan langkahnya ada di
`penilaian/shots.py`. Database lokal adalah salinan produksi, jadi `capture.py` mengganti nama,
NIS, NISN, NIP, NUPTK, NIK, e-mail, telepon, alamat, nama orang tua, tanggal lahir, sekolah asal,
dan catatan bebas di setiap respons API sebelum halaman tampil, lalu menolak memotret bila nilai
asli masih terlihat. Teks bebas lain tidak dikenali otomatis: periksa setiap gambar sebelum commit.
