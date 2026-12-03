"""Scenes of the Penilaian videos: (kind, slide data, narration) per scene, keyed by manual
slug. Slide kinds and fields follow docs/manual/video.py: title, shot (img, width, title,
caption) and text (title, bullets)."""

FOOT = "MTs Persis 241 Al-Ikhlash · Tahun Ajaran 2026/2027"


def opening(title: str, sub: str, narration: str) -> tuple:
    return ("title", {"kicker": "Manual Penilaian", "title": title, "sub": sub, "foot": FOOT}, narration)


def closing(narration: str) -> tuple:
    return ("title", {
        "kicker": "Selesai",
        "title": "Terima kasih",
        "sub": "Manual lengkap tersedia dalam berkas PDF",
        "foot": FOOT,
    }, narration)


SCENES: dict[str, list[tuple]] = {
    "input-nilai": [
        opening("Input Nilai Harian", "Untuk guru mata pelajaran",
                "Video ini memandu cara mengisi nilai harian di aplikasi Penilaian: memilih tugas, "
                "mengetik nilai, menambah catatan, lalu menyimpan."),
        ("shot", {"img": "01-butir.png", "width": 100, "title": "1. Butir Penilaian",
                  "caption": "Pilih tingkat, kelas, dan mata pelajaran. Kolom Terisi menunjukkan siswa yang sudah dinilai."},
         "Masuk lewat 241 Akun, pilih aplikasi Penilaian, lalu buka menu Butir Penilaian di kelompok "
         "Penilaian Harian. Pilih tingkat, kelas, dan mata pelajaran. Kolom Terisi menunjukkan berapa siswa "
         "yang sudah dinilai untuk setiap tugas."),
        ("shot", {"img": "02-halaman-nilai.png", "width": 100, "title": "2. Buka tugas",
                  "caption": "Tekan nama tugas untuk membuka daftar siswa."},
         "Tekan nama tugas yang akan dinilai. Halaman nilai berisi semua siswa di kelas itu, "
         "lengkap dengan kolom nilai dan catatan."),
        ("shot", {"img": "03-isi-nilai.png", "width": 100, "title": "3. Ketik nilai",
                  "caption": "Batas nilai mengikuti skor maksimal tugas, misalnya 0 sampai 20."},
         "Ketik nilai di kolom Nilai. Batasnya tertulis di kotak, sesuai skor maksimal tugas. "
         "Tekan Tab untuk pindah ke siswa berikutnya."),
        ("shot", {"img": "04-catatan.png", "width": 56, "title": "4. Catatan",
                  "caption": "Tekan Tambah di kolom Catatan, tulis, lalu Terapkan."},
         "Bila perlu catatan, misalnya sudah mengikuti remedial, tekan Tambah di kolom Catatan, "
         "tulis catatannya, lalu tekan Terapkan."),
        ("shot", {"img": "05-konfirmasi.png", "width": 50, "title": "5. Simpan",
                  "caption": "Periksa ringkasan, lalu tekan Simpan sekali lagi."},
         "Tekan Simpan di kanan bawah. Aplikasi menampilkan jumlah siswa yang sudah dan belum dinilai. "
         "Periksa, lalu tekan Simpan sekali lagi. Nilai belum tersimpan sebelum konfirmasi ini ditekan."),
        closing("Sekian panduan mengisi nilai harian. Untuk mengisi banyak nilai dari Excel, "
                "lihat manual Impor dan Ekspor Nilai."),
    ],
    "nilai-akhir": [
        opening("Nilai Akhir", "Untuk guru mata pelajaran",
                "Video ini menjelaskan halaman Nilai Akhir: membaca hasil hitungan, melihat rinciannya, "
                "dan mengisi nilai manual bila perlu."),
        ("shot", {"img": "01-tabel.png", "width": 100, "title": "1. Nilai Akhir kelas",
                  "caption": "Nilai per jenis penilaian, nilai akhir, predikat, dan ketuntasan."},
         "Buka menu Rapor, lalu Nilai Akhir. Pilih tingkat, kelas, dan mata pelajaran. Tabel menampilkan "
         "rata-rata harian, tugas, praktikum, ASTS, dan ASAS, lalu nilai akhir, predikat, dan ketuntasan. "
         "Tanda strip berarti nilainya belum ada."),
        ("shot", {"img": "02-rincian.png", "width": 62, "title": "2. Rincian",
                  "caption": "Menu Aksi, Rincian: cara nilai akhir satu siswa dihitung."},
         "Untuk melihat cara nilai dihitung, tekan ikon di kolom Aksi lalu pilih Rincian. Setiap jenis "
         "penilaian dirata-rata dengan bobot tugasnya, lalu dikalikan bobot jenis penilaian."),
        ("shot", {"img": "03-ubah.png", "width": 100, "title": "3. Nilai manual",
                  "caption": "Ubah: isi nilai akhir siswa tertentu, lalu Simpan."},
         "Bila nilai akhir seorang siswa perlu ditetapkan manual, misalnya setelah remedial, tekan Ubah, "
         "isi nilainya di kolom Nilai Akhir, lalu Simpan. Kosongkan kolom itu untuk kembali ke nilai hitungan."),
        ("text", {"title": "Perlu diingat", "bullets": [
            "Bobot jenis penilaian diatur di menu Bobot Penilaian",
            "Nilai ASTS dan ASAS masuk otomatis dari aplikasi Ujian",
            "Nilai manual ditandai (manual) dan dipakai di rapor",
            "Di layar laptop, geser tabel ke kanan untuk melihat Predikat",
        ]}, "Beberapa hal yang perlu diingat. Bobot jenis penilaian diatur di menu Bobot Penilaian. "
            "Nilai ASTS dan ASAS masuk otomatis dari aplikasi Ujian. Nilai manual ditandai dan dipakai di rapor. "
            "Di layar laptop, geser tabel ke kanan untuk melihat kolom predikat."),
        closing("Sekian panduan Nilai Akhir. Periksa nilai akhir sebelum wali kelas mencetak rapor."),
    ],
    "rapor-kelas": [
        opening("Data Rapor Kelas", "Untuk wali kelas",
                "Video ini memandu wali kelas melengkapi data rapor setiap siswa: kepribadian, "
                "ketidakhadiran, dan catatan wali kelas."),
        ("shot", {"img": "01-daftar.png", "width": 100, "title": "1. Data Rapor",
                  "caption": "Kolom Kelengkapan menunjukkan isian yang sudah terisi."},
         "Buka menu Wali Kelas, lalu Data Rapor. Pilih tingkat dan kelas. Kolom Kelengkapan menunjukkan "
         "berapa isian yang sudah terisi untuk setiap siswa."),
        ("shot", {"img": "02-identitas.png", "width": 100, "title": "2. Buka siswa",
                  "caption": "Menu Aksi, Ubah. Identitas siswa tampil di bagian atas."},
         "Tekan ikon Aksi pada siswa, lalu pilih Ubah. Bagian atas berisi identitas siswa dan orang tua. "
         "Identitas yang salah diperbaiki di aplikasi Akademik."),
        ("shot", {"img": "03-kepribadian.png", "width": 100, "title": "3. Kepribadian",
                  "caption": "Pilih predikat Ibadah, Akhlak, dan Kerajinan."},
         "Di bagian Kepribadian, pilih predikat ibadah, akhlak, dan kerajinan."),
        ("shot", {"img": "04-ketidakhadiran.png", "width": 100, "title": "4. Ketidakhadiran",
                  "caption": "Angka awal diambil dari presensi harian."},
         "Di bagian Ketidakhadiran, periksa jumlah hari sakit, izin, dan tanpa keterangan. Angka awal "
         "diambil dari presensi harian. Ubah bila perlu."),
        ("shot", {"img": "05-catatan.png", "width": 100, "title": "5. Catatan dan simpan",
                  "caption": "Tulis catatan, Simpan, lalu pindah siswa dengan tombol panah."},
         "Tulis catatan wali kelas, lalu tekan Simpan. Pindah ke siswa berikutnya dengan tombol panah di "
         "kanan atas. Perubahan yang belum disimpan akan ditanyakan sebelum dibuang."),
        closing("Sekian panduan Data Rapor. Setelah semua siswa lengkap, periksa Leger lalu cetak rapor."),
    ],
    "cetak-rapor": [
        opening("Cetak Rapor", "Untuk wali kelas",
                "Video ini memandu wali kelas mencetak rapor, untuk satu kelas sekaligus atau per siswa."),
        ("text", {"title": "Sebelum mencetak", "bullets": [
            "Data Rapor semua siswa sudah lengkap",
            "Nilai akhir semua mata pelajaran sudah diperiksa di Leger",
            "Pop-up untuk alamat aplikasi diizinkan di peramban",
        ]}, "Sebelum mencetak, pastikan data rapor semua siswa sudah lengkap, nilai semua mata pelajaran "
            "sudah diperiksa di Leger, dan pop-up untuk alamat aplikasi diizinkan di peramban."),
        ("shot", {"img": "01-daftar.png", "width": 100, "title": "1. Cetak Rapor",
                  "caption": "Pilih tingkat dan kelas."},
         "Buka menu Rapor, lalu Cetak Rapor. Pilih tingkat dan kelas. Daftar siswa kelas itu tampil."),
        ("shot", {"img": "02-cetak-kelas.png", "width": 46, "title": "2. Satu kelas",
                  "caption": "Cetak: Sampul, Identitas, Nilai, Rapor, atau Rekap."},
         "Untuk satu kelas sekaligus, tekan Cetak di kanan atas, lalu pilih bagian yang dicetak: sampul, "
         "identitas, nilai, rapor, atau rekap."),
        ("shot", {"img": "03-cetak-siswa.png", "width": 52, "title": "3. Satu siswa",
                  "caption": "Kolom Opsi: pilih bagian rapor satu siswa."},
         "Untuk satu siswa, tekan ikon di kolom Opsi lalu pilih bagian yang dicetak. PDF terbuka di tab "
         "baru. Cetak dengan ukuran kertas sesuai pengaturan sekolah."),
        closing("Sekian panduan Cetak Rapor. Bila isi rapor salah, perbaiki di sumbernya lalu cetak ulang."),
    ],
}
