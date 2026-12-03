#!/usr/bin/env python3
"""Print the Penilaian manuals to PDF with headless Chrome.

Run from 241-apps:  python3 docs/manual/penilaian/build.py [slug ...]

Each <slug>.html is one manual and becomes <slug>.pdf next to it. With no slug, every
manual in the folder is built.
"""
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent


def manuals(args: list[str]) -> list[Path]:
    if args:
        return [HERE / f"{slug}.html" for slug in args]
    return sorted(HERE.glob("*.html"))


def print_pdf(source: Path) -> Path:
    out = source.with_suffix(".pdf")
    subprocess.run(
        [
            "google-chrome", "--headless", "--disable-gpu", "--no-sandbox",
            "--no-pdf-header-footer", "--virtual-time-budget=8000",
            f"--print-to-pdf={out}", source.resolve().as_uri(),
        ],
        check=True, capture_output=True,
    )
    return out


if __name__ == "__main__":
    for source in manuals(sys.argv[1:]):
        if not source.exists():
            sys.exit(f"missing: {source}")
        print("built:", print_pdf(source))
