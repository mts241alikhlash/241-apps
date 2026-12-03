#!/usr/bin/env python3
"""Build the narrated videos of the Penilaian manuals.

Run from 241-apps:  python3 docs/manual/penilaian/video.py <slug> [slug ...]

Reuses the slide, narration and encoding helpers of docs/manual/video.py. Scenes live in
scenes.py; screenshots come from img/<slug>/, the same files the PDF uses. Each video is
written to <slug>.mp4 next to this file.
"""
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))

import video
from scenes import SCENES


def build(slug: str) -> None:
    (HERE / "video-build").mkdir(exist_ok=True)
    video.IMG = HERE / "img" / slug
    video.BUILD = HERE / "video-build" / slug
    video.OUT = HERE / f"{slug}.mp4"
    video.SCENES = SCENES[slug]
    video.main()


if __name__ == "__main__":
    slugs = sys.argv[1:] or list(SCENES)
    for slug in slugs:
        if slug not in SCENES:
            sys.exit(f"no scenes for {slug}; choose from {', '.join(SCENES)}")
        build(slug)
