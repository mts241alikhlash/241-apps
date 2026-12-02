#!/usr/bin/env python3
"""Build guru-soal.mp4: a narrated walkthrough of the manual.

Run from 241-apps:  python3 docs/manual/video.py

Each scene is one slide (HTML rendered at 1920x1080 by headless Chrome) plus one
narration clip (Indonesian neural voice from edge-tts). ffmpeg holds the slide for
the length of its audio, then concatenates the scenes.

Needs: google-chrome, ffmpeg, ffprobe, python3 with edge-tts (pip install edge-tts).
Screenshots come from img/, the same files the PDF uses.
"""
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

HERE = Path(__file__).parent
IMG = HERE / "img"
BUILD = HERE / "video-build"
OUT = HERE / "guru-soal.mp4"
VOICE = "id-ID-GadisNeural"
W, H = 1920, 1080

NAVY = "#1D3D76"
GOLD = "#A99D69"
INK = "#030712"
MUTED = "#6A7282"

# (kind, payload, narration). "title" and "text" carry their own copy; "shot" names a screenshot.
SCENES = [
    ("title", {
        "kicker": "Manual Pengguna",
        "title": "Membuat Soal Ujian",
        "sub": "Panduan guru untuk aplikasi Istiqra (exam-web)",
        "foot": "MTs Persis 241 Al-Ikhlash · Tahun Ajaran 2026/2027",
    }, "Selamat datang. Video ini memandu cara menyusun paket soal di aplikasi Istiqra. "
        "Alurnya singkat: buat paket, isi soal, ajukan, penyetuju memeriksa, lalu paket "
        "dijadwalkan."),

    ("shot", {
        "img": "01-daftar-paket.png",
        "width": 100,
        "title": "1. Paket Soal",
        "caption": "Halaman Paket Soal: filter Mapel, Tingkat, Status, dan tombol Tambah.",
    }, "Setelah masuk lewat akun sekolah, buka menu Paket Soal di kelompok Bank Soal. "
        "Di sini Anda melihat paket milik sendiri. Filter di atas menyaring mapel, tingkat, "
        "dan status. Tombol Tambah di kanan atas memulai paket baru."),

    ("shot", {
        "img": "02-tambah-paket.png",
        "width": 56,
        "title": "2. Membuat paket",
        "caption": "Dialog Tambah Paket. Ketiga kolom bertanda bintang wajib diisi.",
    }, "Isi judul paket dengan nama yang mudah dikenali, pilih mapel, lalu pilih tingkat. "
        "Perlu diingat, mapel dan tingkat tidak bisa diubah setelah paket dibuat. "
        "Kalau salah pilih, hapus paket yang masih berstatus draf dan buat ulang."),

    ("shot", {
        "img": "04-form-soal.png",
        "width": 100,
        "title": "3. Menulis soal",
        "caption": "Editor soal: teks soal di kiri, jenis dan kunci di kanan, pratinjau di bawah.",
    }, "Editor terbagi dua. Di kiri, kotak soal dengan bilah format: tebal, miring, garis bawah, "
        "pangkat, indeks, daftar, sisipkan rumus, dan sisipkan gambar. Di kanan, jenis soal, poin, "
        "pilihan jawaban, dan kunci. Di bawah selalu ada pratinjau seperti yang dilihat siswa."),

    ("shot", {
        "img": "05-jenis-soal.png",
        "width": 40,
        "title": "4. Lima jenis soal",
        "caption": "Pilihan Ganda, Pilihan Ganda Kompleks, Benar/Salah, Isian Singkat, Uraian.",
    }, "Ada lima jenis soal. Pilihan Ganda memakai satu kunci. Pilihan Ganda Kompleks memakai "
        "beberapa kunci. Benar atau Salah tanpa pilihan jawaban. Isian Singkat menerima beberapa "
        "variasi jawaban yang dianggap benar. Uraian berisi panduan penilaian dan diperiksa manual."),

    ("shot", {
        "img": "12-rumus.png",
        "width": 52,
        "title": "5. Menyisipkan rumus",
        "caption": "Rumus ditulis dalam LaTeX, misalnya pecahan satu per dua.",
    }, "Untuk soal matematika, tekan tombol sisipkan rumus, lalu tulis rumus dalam LaTeX. "
        "Contohnya, pecahan ditulis backslash frac, lalu pembilang dan penyebut dalam kurung kurawal. "
        "Pratinjau di bawah kolom isian memperlihatkan hasilnya sebelum disisipkan."),

    ("shot", {
        "img": "06-simpan-soal.png",
        "width": 54,
        "title": "6. Menyimpan soal",
        "caption": "Dialog Simpan Soal: jumlah soal, total poin, dan penulis.",
    }, "Satu paket boleh memuat beberapa soal sekaligus. Tekan tombol simpan, lalu periksa "
        "ringkasan: jumlah soal, total poin, dan penulis. Hanya soal yang lolos validasi yang "
        "dihitung. Kalau ada yang belum lengkap, aplikasi menampilkan pesannya dan Anda kembali "
        "ke editor."),

    ("shot", {
        "img": "07-impor.png",
        "width": 78,
        "title": "7. Impor dari Excel atau Word",
        "caption": "Unduh template, isi soalnya, lalu unggah. Maksimal 500 soal dan 10 MB.",
    }, "Untuk banyak soal, gunakan impor. Unduh template Excel atau Word, isi soalnya, lalu unggah. "
        "Batasnya lima ratus soal per berkas dan sepuluh megabita. Kolom jenis harus salah satu dari "
        "lima nama resmi, dan kunci Pilihan Ganda berupa satu huruf. Baris yang gagal ditampilkan "
        "beserta alasannya."),

    ("shot", {
        "img": "11-ambil-soal.png",
        "width": 82,
        "title": "8. Menyalin soal",
        "caption": "Ambil soal dari paket lain yang sudah disetujui.",
    }, "Soal dari paket yang sudah disetujui bisa disalin ke paket Anda. Tekan Ambil soal, pilih "
        "Ambil dari paket lain, tentukan paket asal, lalu salin. Soal hasil salinan ditandai "
        "Salinan dan tetap bisa Anda ubah tanpa memengaruhi paket asal."),

    ("shot", {
        "img": "13-opsi-paket.png",
        "width": 34,
        "title": "9. Mengajukan paket",
        "caption": "Menu Opsi: Lihat, Ajukan, Ganti judul, Hapus.",
    }, "Kalau paket sudah siap, buka menu Opsi pada baris paket dan pilih Ajukan. Isi menu "
        "menyesuaikan status paket, jadi kalau sebuah aksi tidak muncul, itu karena status atau izin "
        "akun Anda. Setelah diajukan, paket terkunci sampai penyetuju memutuskan."),

    ("shot", {
        "img": "09-tinjau-paket.png",
        "width": 100,
        "title": "10. Meninjau paket",
        "caption": "Halaman tinjau: daftar soal, pratinjau, catatan per soal.",
    }, "Penyetuju membuka menu Persetujuan Paket, memeriksa tiap soal lewat daftar soal dan "
        "pratinjau, lalu memutuskan. Bila ada yang salah, tulis catatan pada soal itu dan tekan "
        "Kembalikan. Anda tidak dapat menyetujui paket yang Anda susun sendiri."),

    ("text", {
        "title": "11. Status paket",
        "rows": [
            ("Draf", "Bisa diisi, diubah, diajukan, dihapus"),
            ("Menunggu tinjauan", "Terkunci menunggu keputusan"),
            ("Dikembalikan", "Perlu perbaikan, lalu ajukan ulang"),
            ("Disetujui", "Siap dijadwalkan; mengubahnya kembali ke Draf"),
            ("Terjadwal", "Tidak bisa diubah; kunci hanya bisa diralat"),
        ],
    }, "Kenali lima status paket. Draf masih bebas diubah. Menunggu tinjauan terkunci. "
        "Dikembalikan berarti perlu perbaikan. Disetujui siap dijadwalkan, dan mengubahnya "
        "mengembalikan paket ke draf. Terjadwal tidak bisa diubah lagi."),

    ("text", {
        "title": "12. Ralat kunci",
        "bullets": [
            "Hanya untuk paket Terjadwal, dengan izin khusus",
            "Pilih: Bonus untuk semua, atau Ganti kunci jawaban",
            "Alasan wajib diisi, minimal 5 karakter",
            "Setiap ralat tercatat di jejak audit",
        ],
    }, "Kalau kunci jawaban ternyata salah setelah ujian berjalan, jangan mengubah paket. Gunakan "
        "Ralat kunci. Pilih bonus untuk semua bila soal dibatalkan, atau ganti kunci jawaban bila "
        "kuncinya tertulis salah. Alasan wajib diisi dan setiap ralat tercatat di jejak audit."),

    ("text", {
        "title": "13. Jika ada kendala",
        "bullets": [
            "Paket tidak muncul: kosongkan filter",
            "Tombol Tambah hilang: paket terkunci",
            "Soal gagal disimpan: baca pesan merah",
            "Impor ditolak: periksa kolom Jenis dan Kunci",
            "Lapor dengan nama paket, judul soal, dan pesan di layar",
        ],
    }, "Beberapa kendala yang sering terjadi. Paket tidak muncul, kosongkan filter. Tombol tambah "
        "hilang, berarti paket terkunci. Soal gagal disimpan, baca pesan merah di bawah kartu soal. "
        "Impor ditolak, periksa kolom jenis dan kunci. Saat melapor, sertakan nama paket, judul soal, "
        "dan pesan yang tampil."),

    ("title", {
        "kicker": "Selesai",
        "title": "Selamat menyusun soal",
        "sub": "Manual lengkap tersedia dalam berkas PDF dan Word",
        "foot": "MTs Persis 241 Al-Ikhlash · Istiqra",
    }, "Sekian panduan ini. Manual lengkap dalam bentuk PDF dan Word tersedia bersama video ini. "
        "Selamat menyusun soal."),
]


def esc(text: str) -> str:
    return (text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def slide_html(kind: str, data: dict) -> str:
    font = HERE / "brand" / "fonts" / "DMSans-var.woff2"
    base = f"""
    @font-face {{ font-family:'DM Sans'; src:url("file://{font}") format('woff2');
                  font-weight:100 1000; font-display:block; }}
    * {{ box-sizing:border-box; margin:0; padding:0; }}
    body {{ width:{W}px; height:{H}px; font-family:'DM Sans'; background:#fff; color:{INK};
            overflow:hidden; }}
    .slide {{ width:{W}px; height:{H}px; padding:80px 110px; display:flex;
              flex-direction:column; }}
    .kicker {{ font-size:26px; letter-spacing:9px; text-transform:uppercase; color:{GOLD}; }}
    h1 {{ font-size:78px; line-height:1.1; font-weight:700; color:{NAVY}; }}
    .sub {{ font-size:32px; color:{MUTED}; margin-top:22px; }}
    .rule {{ width:150px; height:6px; background:{GOLD}; margin:38px 0 0; }}
    .foot {{ margin-top:auto; font-size:24px; color:{MUTED};
             border-top:2px solid #E5E7EB; padding-top:26px; }}
    """

    if kind == "title":
        return f"""<html><head><meta charset="utf-8"><style>{base}
        body {{ background:{NAVY}; }}
        .slide {{ position:relative; }}
        .slide {{ justify-content:center; padding:0 140px; }}
        .inner {{ display:flex; flex-direction:column; height:100%; justify-content:center; }}
        .kicker {{ color:#C9BE8C; }}
        h1 {{ color:#fff; font-size:96px; }}
        .sub {{ color:#D7DEEC; font-size:36px; }}
        .foot {{ color:#B9C3D6; border-top:2px solid rgba(255,255,255,.25); }}
        </style></head><body><div class="slide">
          <div class="inner">
          <div class="kicker">{esc(data['kicker'])}</div>
          <h1 style="margin-top:34px">{esc(data['title'])}</h1>
          <div class="rule"></div>
          <div class="sub">{esc(data['sub'])}</div>
          </div>
          <div class="foot" style="position:absolute;left:140px;right:140px;bottom:80px">
            {esc(data['foot'])}</div>
        </div></body></html>"""

    if kind == "text":
        if "rows" in data:
            body = "".join(
                f'<tr><td class="k">{esc(k)}</td><td>{esc(v)}</td></tr>' for k, v in data["rows"]
            )
            content = f"""<table>{body}</table>
            <style>
              table {{ width:100%; border-collapse:collapse; margin-top:44px; font-size:32px; }}
              td {{ padding:22px 26px; border-bottom:2px solid #E5E7EB; vertical-align:top; }}
              td.k {{ width:38%; font-weight:600; color:{NAVY}; }}
            </style>"""
        else:
            items = "".join(f"<li>{esc(b)}</li>" for b in data["bullets"])
            content = f"""<ul>{items}</ul>
            <style>
              ul {{ margin-top:40px; padding-left:0; list-style:none; }}
              li {{ font-size:36px; padding:20px 0 20px 56px; position:relative;
                    border-bottom:2px solid #E5E7EB; }}
              li::before {{ content:''; position:absolute; left:0; top:36px; width:16px; height:16px;
                            border-radius:50%; background:{GOLD}; }}
            </style>"""
        return f"""<html><head><meta charset="utf-8"><style>{base}
        .slide {{ justify-content:center; }}
        h1 {{ margin-bottom:0; }}
        </style></head><body>
        <div class="slide">
          <h1>{esc(data['title'])}</h1>
          <div class="rule"></div>
          {content}
        </div></body></html>"""

    image = IMG / data["img"]
    return f"""<html><head><meta charset="utf-8"><style>{base}
    .head {{ flex:0 0 auto; }}
    h1 {{ font-size:58px; }}
    .shot {{ flex:1 1 auto; min-height:0; margin-top:26px; display:flex;
             align-items:center; justify-content:center; padding:0 6px; }}
    /* Fill the available height: menu and dialog crops are small, and shrinking them
       to their natural size makes them unreadable on a 1080p frame. */
    .shot img {{ width:{data.get('width', 100)}%; max-width:100%; height:auto;
                 max-height:100%; object-fit:contain;
                 border:2px solid #D6DAE1; border-radius:10px;
                 box-shadow:0 18px 44px rgba(3,7,18,.14); }}
    .cap {{ flex:0 0 auto; font-size:26px; color:{MUTED}; margin-top:26px;
            padding-top:18px; border-top:2px solid #E5E7EB; }}
    </style></head><body><div class="slide">
      <div class="head">
        <h1>{esc(data['title'])}</h1>
        <div class="rule" style="margin-top:22px;width:110px;height:5px"></div>
      </div>
      <div class="shot"><img src="file://{image}"></div>
      <div class="cap">{esc(data['caption'])}</div>
    </div></body></html>"""


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)


def render_slide(index: int, html: str) -> Path:
    page = BUILD / f"slide-{index:02d}.html"
    page.write_text(html)
    png = BUILD / f"slide-{index:02d}.png"
    run([
        "google-chrome", "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
        f"--window-size={W},{H}", "--force-device-scale-factor=1",
        "--virtual-time-budget=4000", f"--screenshot={png}", str(page),
    ])
    return png


async def speak(text: str, out: Path) -> None:
    await edge_tts.Communicate(text, VOICE, rate="-4%").save(str(out))


def duration(path: Path) -> float:
    result = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "json", str(path),
    ])
    return float(json.loads(result.stdout)["format"]["duration"])


def main() -> None:
    BUILD.mkdir(exist_ok=True)
    clips = []

    for index, (kind, data, narration) in enumerate(SCENES, 1):
        png = render_slide(index, slide_html(kind, data))
        audio = BUILD / f"voice-{index:02d}.mp3"
        # edge-tts needs the network; keep the clip so a re-render works offline.
        if not audio.exists() or audio.stat().st_size == 0:
            asyncio.run(speak(narration, audio))
        length = duration(audio)
        clip = BUILD / f"clip-{index:02d}.mp4"
        # Hold the slide for the narration plus a short tail. Hard cuts between slides:
        # a fade would take a white slide through black and read as a flash.
        run([
            "ffmpeg", "-y", "-v", "error",
            "-loop", "1", "-framerate", "30", "-i", str(png),
            "-i", str(audio),
            "-t", f"{length + 1.2:.2f}",
            "-vf", "format=yuv420p",
            "-af", "apad=pad_dur=1.2",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2",
            "-shortest", str(clip),
        ])
        clips.append(clip)
        print(f"scene {index:02d}  {length:5.1f}s  {kind:5}  {data.get('title', '')}")

    for temp in BUILD.glob("slide-*.html"):
        temp.unlink()
    for temp in BUILD.glob("slide-*.png"):
        temp.unlink()

    listing = BUILD / "clips.txt"
    listing.write_text("".join(f"file '{c}'\n" for c in clips))
    run([
        "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
        "-i", str(listing), "-c", "copy", "-movflags", "+faststart", str(OUT),
    ])
    for temp in BUILD.glob("clip-*.mp4"):
        temp.unlink()
    listing.unlink(missing_ok=True)

    print(f"built: {OUT}  {duration(OUT):.1f}s")


if __name__ == "__main__":
    main()
