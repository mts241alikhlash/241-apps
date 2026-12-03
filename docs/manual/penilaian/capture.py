#!/usr/bin/env python3
"""Capture the screenshots of the Penilaian manuals from the local stack.

Run from 241-apps, with `node dev.mjs account assessment` running:

    MANUAL_USER=<identifier> MANUAL_PASSWORD=<password> \
        python3 docs/manual/penilaian/capture.py <slug> [shot ...]

The local database is a copy of production, so every person's name, NIS, NISN, NIP,
NUPTK, NIK, e-mail, phone and username is replaced in the API responses before the page
renders. The replacement list is read from the local database at start and never written
to disk. Shots are declared in shots.py.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import Page, Route, sync_playwright

from shots import SHOTS

HERE = Path(__file__).parent
ACCOUNT = "http://localhost:5180"
APP = "http://localhost:5179"
CONTAINER = "241-apps-postgres-1"

MALE = [
    "Ahmad", "Budi", "Dimas", "Fajar", "Galih", "Hafiz", "Ilham", "Joko", "Kurniawan", "Lukman",
    "Muhammad", "Naufal", "Rafi", "Rizal", "Satria", "Taufik", "Umar", "Wahyu", "Yusuf", "Zaki",
    "Arif", "Bayu", "Daffa", "Faisal", "Hasan", "Irfan", "Khalid", "Raihan", "Salman", "Yahya",
]
FEMALE = [
    "Aisyah", "Bunga", "Citra", "Dewi", "Fitri", "Hana", "Indah", "Khadijah", "Laila", "Maryam",
    "Nabila", "Nadia", "Putri", "Rahma", "Salma", "Siti", "Tiara", "Ulfa", "Wulan", "Zahra",
    "Alya", "Annisa", "Fatimah", "Hasna", "Kamila", "Najwa", "Qonita", "Rania", "Syifa", "Zalfa",
]
FAMILY = {
    "MALE": [
        "Rahman", "Hidayat", "Saputra", "Pratama", "Maulana", "Nugraha", "Kusuma", "Ramadhan",
        "Firmansyah", "Wibowo", "Hakim", "Setiawan", "Fauzan", "Syahputra", "Akbar", "Mubarak",
    ],
    "FEMALE": [
        "Lestari", "Permata", "Anggraini", "Safitri", "Azzahra", "Nuraini", "Amalia", "Aulia",
        "Maharani", "Handayani", "Rahmawati", "Salsabila", "Khairunnisa", "Kusumawati", "Fitriani",
        "Ramadhani",
    ],
}


def fake_name(pool: list[str], index: int, gender: str = "MALE") -> str:
    first = pool[index % len(pool)]
    families = FAMILY[gender]
    family = families[(index // len(pool) * 7 + index) % len(families)]
    return f"{first} {family}"


def sql(database: str, query: str) -> list[list[str]]:
    out = subprocess.run(
        ["docker", "exec", CONTAINER, "psql", "-U", "mts241", "-d", database,
         "-At", "-F", "\t", "-c", query],
        check=True, capture_output=True, text=True,
    ).stdout
    return [line.split("\t") for line in out.splitlines() if line]


def replacements() -> list[tuple[str, str]]:
    pairs: dict[str, str] = {}
    counts = {"MALE": 0, "FEMALE": 0}
    for user_id, name, gender, nik, email, phone, identifier in sql(
        "identity",
        "select p.user_id, p.name, coalesce(p.gender::text, 'MALE'), coalesce(p.nik, ''),"
        " coalesce(p.email, ''), coalesce(p.phone, ''), u.identifier"
        " from profiles p join users u on u.id = p.user_id order by p.user_id",
    ):
        pool = FEMALE if gender == "FEMALE" else MALE
        index = counts["FEMALE" if gender == "FEMALE" else "MALE"]
        counts["FEMALE" if gender == "FEMALE" else "MALE"] += 1
        fake = fake_name(pool, index, "FEMALE" if gender == "FEMALE" else "MALE")
        pairs[name] = fake
        bare = re.split(r",\s*", name)[0].strip()
        if bare and bare != name:
            pairs[bare] = fake
        slug = fake.lower().replace(" ", ".")
        if identifier and identifier != "admin":
            pairs[identifier] = slug
        if email:
            pairs[email] = f"{slug}@contoh.sch.id"
        if nik:
            pairs[nik] = "3273" + str(len(pairs)).zfill(12)[-12:]
        if phone:
            pairs[phone] = "0812" + str(len(pairs)).zfill(8)[-8:]
    for index, (nis, nisn) in enumerate(sql("student", "select nis, nisn from students order by nis")):
        pairs[nis] = f"2526{index + 1:05d}"
        pairs[nisn] = f"00{index + 1:08d}"
    for index, (nip, nuptk) in enumerate(
        sql("hr", "select coalesce(nip, ''), coalesce(nuptk, '') from employees order by id")
    ):
        if nip:
            pairs[nip] = f"1980010120{index + 1:08d}"
        if nuptk:
            pairs[nuptk] = f"12345678{index + 1:08d}"
    real = {k: v for k, v in pairs.items() if len(k) >= 4}
    real["Dummy "] = ""
    return sorted(real.items(), key=lambda pair: -len(pair[0]))


STREETS = ["Jl. Melati", "Jl. Mawar", "Jl. Kenanga", "Jl. Flamboyan", "Jl. Cempaka", "Jl. Anggrek"]
PARENT_MALE = ["Agus", "Dedi", "Hendra", "Iwan", "Ujang", "Asep", "Dadang", "Yayat"]
PARENT_FEMALE = ["Euis", "Neneng", "Yanti", "Ida", "Nur", "Imas", "Tati", "Lilis"]


def seed(value: str) -> int:
    return sum((index + 1) * ord(char) for index, char in enumerate(value))


def fake_field(key: str, value: str) -> str | None:
    if not value or not value.strip():
        return None
    n = seed(value)
    if key in ("address", "parentAddress", "guardianAddress"):
        return f"{STREETS[n % len(STREETS)]} No. {n % 90 + 1}, Kota Bandung"
    if key == "birthDate":
        return f"2013-{n % 12 + 1:02d}-{n % 27 + 1:02d}" + value[10:]
    if key in ("fatherName", "guardianName"):
        return f"{PARENT_MALE[n % len(PARENT_MALE)]} {FAMILY['MALE'][n % len(FAMILY['MALE'])]}"
    if key == "motherName":
        return f"{PARENT_FEMALE[n % len(PARENT_FEMALE)]} {FAMILY['FEMALE'][n % len(FAMILY['FEMALE'])]}"
    if key == "homeroomNote":
        return ("Menunjukkan perkembangan yang baik di semester ini. Aktif bertanya dan rajin "
                "mengerjakan tugas. Pertahankan semangat belajar dan tingkatkan ketelitian.")
    if key == "note":
        return "Sudah mengikuti remedial."
    if key == "previousSchool":
        return f"SD Contoh {n % 9 + 1}"
    if key in ("phone", "nik"):
        return "".join(str((n + i) % 10) for i in range(len(value)))
    return None


class Masker:
    def __init__(self, pairs: list[tuple[str, str]]):
        self.pairs = pairs
        self.pattern = re.compile("|".join(re.escape(real) for real, _ in pairs))
        self.lookup = dict(pairs)
        self.hidden: set[str] = set()

    def text(self, value: str) -> str:
        return self.pattern.sub(lambda m: self.lookup[m.group(0)], value)

    def walk(self, value):
        if isinstance(value, str):
            return self.text(value)
        if isinstance(value, list):
            return [self.walk(item) for item in value]
        if isinstance(value, dict):
            out = {}
            for key, item in value.items():
                fake = fake_field(key, item) if isinstance(item, str) else None
                if key == "addressLines" and isinstance(item, list):
                    out[key] = [fake_field("address", line) or line for line in item[:1]] + [
                        line for line in item[1:] if not re.search(r"RT|Kp\.|Jl\.|Gg\.|Blok", line)
                    ]
                else:
                    if fake is not None and len(item) >= 6:
                        self.hidden.add(item[:10] if key == "birthDate" else item)
                    out[key] = fake if fake is not None else self.walk(item)
            return out
        return value

    def leaks(self, page_text: str) -> list[str]:
        found = [real for real, fake in self.pairs if fake and len(real) >= 6 and real in page_text]
        return found + [real for real in self.hidden if real in page_text]


def install(page: Page, masker: Masker) -> None:
    def handle(route: Route) -> None:
        if route.request.resource_type not in ("fetch", "xhr"):
            route.continue_()
            return
        response = route.fetch()
        kind = response.headers.get("content-type", "")
        if "json" not in kind:
            route.fulfill(response=response)
            return
        body = masker.walk(json.loads(response.text() or "null"))
        route.fulfill(response=response, body=json.dumps(body))

    page.route("**/*", handle)


def sign_in(page: Page) -> None:
    user = os.environ["MANUAL_USER"]
    password = os.environ["MANUAL_PASSWORD"]
    page.goto(f"{ACCOUNT}/login")
    page.get_by_label(re.compile("username|nama pengguna|identitas|NIP|email", re.I)).first.fill(user)
    page.get_by_label(re.compile("password|kata sandi", re.I)).first.fill(password)
    page.get_by_role("button", name=re.compile("^masuk", re.I)).first.click()
    page.wait_for_url(re.compile(r"localhost:5180/(?!login)"))
    page.goto(f"{APP}/dashboard")
    page.wait_for_url(re.compile(r"localhost:5179/dashboard"))
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(3000)


def run_actions(page: Page, actions: list) -> None:
    for action in actions:
        verb, *args = action
        if verb == "click":
            page.locator(args[0]).first.click()
        elif verb == "role":
            page.get_by_role(args[0], name=re.compile(args[1], re.I)).first.click()
        elif verb == "text":
            page.get_by_text(re.compile(args[0], re.I)).first.click()
        elif verb == "pick":
            page.wait_for_timeout(500)
            field = page.get_by_label(args[0], exact=True)
            if field.count() == 0:
                field = page.locator(
                    f"xpath=//label[normalize-space()='{args[0]}']/.."
                    "//*[@role='combobox' or self::button][1]"
                )
            if field.count() == 0:
                continue
            current = field.first.inner_text().strip()
            if current and not current.startswith("Pilih") and re.search(args[1], current):
                continue
            field.first.click()
            option = page.get_by_role("option", name=re.compile(args[1])).first
            try:
                option.click(timeout=4000)
            except Exception:
                print(f"  warn: no option {args[1]!r} in {args[0]!r}")
                page.keyboard.press("Escape")
        elif verb == "fillnth":
            page.locator(args[0]).nth(int(args[1])).fill(args[2])
        elif verb == "clicknth":
            page.locator(args[0]).nth(int(args[1])).click()
        elif verb == "fill":
            page.locator(args[0]).first.fill(args[1])
        elif verb == "press":
            page.keyboard.press(args[0])
        elif verb == "wait":
            page.wait_for_timeout(int(args[0]))
        elif verb == "waitfor":
            page.locator(args[0]).first.wait_for()
        elif verb == "scroll":
            page.locator(args[0]).first.scroll_into_view_if_needed()
        elif verb == "eval":
            page.evaluate(args[0])
        else:
            raise ValueError(f"unknown action {verb}")
        page.wait_for_load_state("networkidle")


def shoot(page: Page, masker: Masker, slug: str, shot: dict) -> Path:
    out = HERE / "img" / slug / shot["file"]
    out.parent.mkdir(parents=True, exist_ok=True)
    if "viewport" in shot:
        page.set_viewport_size({"width": shot["viewport"][0], "height": shot["viewport"][1]})
    if "url" in shot:
        page.goto(APP + shot["url"])
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(600)
    run_actions(page, shot.get("actions", []))
    page.wait_for_timeout(400)
    leaks = masker.leaks(page.locator("body").inner_text())
    if leaks:
        raise SystemExit(f"{slug}/{shot['file']}: real data visible ({len(leaks)} values)")
    if "selector" in shot:
        page.locator(shot["selector"]).first.screenshot(path=str(out))
    elif "clip" in shot:
        x, y, w, h = shot["clip"]
        page.screenshot(path=str(out), clip={"x": x, "y": y, "width": w, "height": h})
    else:
        page.screenshot(path=str(out))
    if "max_height" in shot:
        from PIL import Image
        image = Image.open(out)
        image.crop((0, 0, image.width, min(image.height, shot["max_height"] * 2))).save(out)
    if "viewport" in shot:
        page.set_viewport_size({"width": 1440, "height": 900})
    return out


def main(slug: str, only: list[str]) -> None:
    masker = Masker(replacements())
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        context = browser.new_context(
            viewport={"width": 1440, "height": 900}, device_scale_factor=2, locale="id-ID",
            color_scheme="light",
        )
        page = context.new_page()
        install(page, masker)
        sign_in(page)
        for shot in SHOTS[slug]:
            if only and shot["file"] not in only:
                continue
            try:
                print("shot:", shoot(page, masker, slug, shot))
            except SystemExit:
                raise
            except Exception as error:
                print(f"fail: {shot['file']}: {str(error).splitlines()[0]}")
        browser.close()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: capture.py <slug> [shot.png ...]")
    main(sys.argv[1], sys.argv[2:])
