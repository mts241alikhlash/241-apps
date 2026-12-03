"""Screenshots per manual: file name, page, actions before the shot, and an optional
element selector, clip [x, y, width, height] or viewport [width, height].
Actions: ("click", css), ("clicknth", css, n), ("role", role, name regex), ("text", regex),
("pick", field label, option regex), ("fill", css, value), ("fillnth", css, n, value),
("press", key), ("wait", ms), ("waitfor", css), ("scroll", css), ("eval", js)."""

ROW_MENU = "tbody tr td:last-child button"


def content(height: int) -> list[int]:
    return [272, 56, 1160, height]


def class_filter(subject: bool = True) -> list:
    picks = [("wait", 1500), ("pick", "Tingkat", "^VII$"), ("pick", "Kelas", "VII-A"), ("wait", 1000)]
    if subject:
        picks += [("pick", "Mata Pelajaran", "Akidah Akhlak"), ("wait", 1500)]
    return picks


SHOTS: dict[str, list[dict]] = {
    "daftar-tugas": [
        {"file": "01-menu.png", "url": "/assessment/tasks", "clip": [8, 8, 260, 290]},
        {"file": "02-filter.png", "actions": class_filter(), "clip": content(400)},
        {"file": "03-tambah.png", "actions": [("role", "button", "^Tambah$"), ("wait", 600)], "selector": "[role=dialog]"},
        {"file": "04-aksi.png", "actions": [("press", "Escape"), ("wait", 400), ("click", ROW_MENU), ("wait", 600)], "clip": [700, 160, 732, 200]},
    ],
    "input-nilai": [
        {"file": "01-butir.png", "url": "/assessment/items", "actions": class_filter(), "clip": content(400)},
        {"file": "02-halaman-nilai.png", "actions": [("text", "^UH 3$"), ("wait", 1500)], "clip": content(420)},
        {"file": "03-isi-nilai.png", "actions": [
            ("fillnth", "input[type=number]", 0, "18"), ("fillnth", "input[type=number]", 1, "15"),
            ("fillnth", "input[type=number]", 2, "17"), ("press", "Tab"),
        ], "clip": content(300)},
        {"file": "04-catatan.png", "actions": [("role", "button", "^Tambah$"), ("wait", 500)], "selector": "[role=dialog]"},
        {"file": "05-konfirmasi.png", "actions": [
            ("fillnth", "[role=dialog] textarea", 0, "Sudah mengikuti remedial."),
            ("role", "button", "^Terapkan$"), ("wait", 400), ("role", "button", "^Simpan$"), ("wait", 500),
        ], "selector": "[role=dialog]"},
        {"file": "06-footer.png", "actions": [("press", "Escape"), ("wait", 400)], "clip": [272, 800, 1160, 100]},
    ],
    "impor-ekspor-nilai": [
        {"file": "01-impor.png", "url": "/assessment/score-exchange", "actions": class_filter(), "clip": content(560)},
        {"file": "02-ekspor.png", "actions": [("role", "tab", "Ekspor Nilai"), ("wait", 1000)], "clip": content(560)},
        {"file": "03-rdm.png", "actions": [("role", "tab", "Isi Template RDM"), ("wait", 1000)], "clip": content(700)},
    ],
    "nilai-ujian": [
        {"file": "01-nilai.png", "url": "/exam-score", "actions": [
            ("wait", 2000), ("pick", "Periode", "ASTS"), ("pick", "Tingkat", "^VII$"), ("pick", "Kelas", "VII-A"),
            ("wait", 1000), ("pick", "Mata Pelajaran", "Akidah Akhlak"), ("wait", 1500)], "clip": content(480)},
        {"file": "02-ekspor.png", "url": "/exam-score/export", "actions": class_filter(), "clip": content(560)},
    ],
    "bobot-penilaian": [
        {"file": "01-daftar.png", "url": "/assessment/weights", "actions": [("wait", 1500)], "clip": content(300)},
        {"file": "02-tingkat.png", "actions": [("click", ROW_MENU), ("role", "menuitem", "Buka"), ("wait", 1500)], "clip": content(200)},
        {"file": "03-kelas.png", "actions": [("click", ROW_MENU), ("role", "menuitem", "."), ("wait", 1500)], "clip": content(200)},
        {"file": "04-dialog.png", "actions": [("click", ROW_MENU), ("role", "menuitem", "."), ("wait", 1200)], "selector": "[role=dialog]"},
        {"file": "05-standar.png", "actions": [("role", "button", "Isi Standar"), ("wait", 800)], "selector": "[role=dialog]"},
    ],
    "nilai-akhir": [
        {"file": "01-tabel.png", "url": "/report-card/final-scores", "viewport": [1920, 900],
         "actions": class_filter(), "clip": [272, 56, 1640, 460]},
        {"file": "02-rincian.png", "actions": [("clicknth", ROW_MENU, 6), ("role", "menuitem", "Rincian"), ("wait", 1200)], "selector": "[role=dialog]", "max_height": 420},
        {"file": "03-ubah.png", "url": "/report-card/final-scores", "viewport": [1920, 900],
         "actions": class_filter() + [("role", "button", "^Ubah$"), ("wait", 800)], "clip": [272, 56, 1640, 460]},
    ],
    "input-kehadiran": [
        {"file": "01-tingkat.png", "url": "/attendance/input", "actions": [("wait", 1500)], "clip": content(250)},
        {"file": "02-kelas.png", "actions": [("clicknth", ROW_MENU, 1), ("role", "menuitem", "Buka"), ("wait", 1500)], "clip": content(200)},
        {"file": "03-input.png", "actions": [("click", ROW_MENU), ("role", "menuitem", "."), ("wait", 2500)], "clip": content(460)},
        {"file": "04-status.png", "actions": [("clicknth", "tbody tr td button[role=combobox]", 1), ("wait", 500)], "clip": [700, 160, 500, 400]},
        {"file": "05-konfirmasi.png", "actions": [
            ("role", "option", "^Sakit$"), ("wait", 300), ("fillnth", "tbody tr td input", 1, "Surat dari orang tua"),
            ("role", "button", "Simpan Kehadiran"), ("wait", 800)], "selector": "[role=alertdialog], [role=dialog]"},
    ],
    "nilai-ekskul": [
        {"file": "01-pilih.png", "url": "/extracurricular/scores", "actions": [("wait", 2000), ("pick", "Ekstrakurikuler", "Arabic Club"), ("wait", 1500)], "clip": content(520)},
    ],
    "kokurikuler": [
        {"file": "01-daftar.png", "url": "/cocurricular", "actions": class_filter(False), "clip": content(320)},
        {"file": "02-nilai.png", "actions": [("clicknth", ROW_MENU, 1), ("role", "menuitem", "Penilaian|Lihat Nilai"), ("wait", 1500)], "clip": content(460)},
        {"file": "03-simpan.png", "actions": [("clicknth", "tbody tr td button[role=combobox]", 4), ("wait", 400), ("role", "option", "^Baik$"), ("wait", 400)], "clip": [272, 780, 1160, 120]},
    ],
    "rapor-kelas": [
        {"file": "01-daftar.png", "url": "/class-teacher/report-data", "actions": class_filter(False) + [("wait", 1500)], "clip": content(460)},
        {"file": "02-identitas.png", "actions": [("click", ROW_MENU), ("role", "menuitem", "Ubah"), ("wait", 2500)], "clip": content(400)},
        {"file": "03-kepribadian.png", "actions": [("scroll", "text=Kepribadian"), ("wait", 500)], "fullpage_selector": True, "selector": "xpath=//*[normalize-space()='Kepribadian']/ancestor::*[@data-slot='card'][1]"},
        {"file": "04-ketidakhadiran.png", "actions": [("scroll", "text=Ketidakhadiran")], "selector": "xpath=//*[normalize-space()='Ketidakhadiran']/ancestor::*[@data-slot='card'][1]"},
        {"file": "05-catatan.png", "actions": [("scroll", "text=Catatan Wali Kelas")], "selector": "xpath=//*[normalize-space()='Catatan Wali Kelas']/ancestor::*[@data-slot='card'][1]"},
    ],
    "leger": [
        {"file": "01-leger.png", "url": "/class-teacher/ledger", "actions": class_filter(False) + [("wait", 5000)], "clip": content(460)},
    ],
    "cetak-rapor": [
        {"file": "01-daftar.png", "url": "/report-card/print", "actions": class_filter(False) + [("wait", 1500)], "clip": content(380)},
        {"file": "02-cetak-kelas.png", "actions": [("role", "button", "^Cetak$"), ("wait", 600)], "clip": [1000, 56, 432, 300]},
        {"file": "03-cetak-siswa.png", "actions": [("press", "Escape"), ("wait", 300), ("click", ROW_MENU), ("wait", 600)], "clip": [900, 160, 532, 260]},
    ],
}
