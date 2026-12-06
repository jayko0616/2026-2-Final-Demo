#!/usr/bin/env python3
"""Build the 150-second slide reel and the combined 4-minute demo video."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import fitz
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / "TIPS_team11.pdf"
OUTPUT = ROOT / "output"
SLIDE_DIR = ROOT / "tmp" / "video-slides"
DEMO = OUTPUT / "demo.mp4"
SLIDES_VIDEO = SLIDE_DIR / "slides-150s.mp4"
COMBINED = OUTPUT / "final.mp4"


def require_inputs() -> None:
    missing = [path for path in (PDF, DEMO) if not path.exists()]
    if missing:
        raise FileNotFoundError("Missing required input(s): " + ", ".join(map(str, missing)))
    if not shutil.which("ffmpeg"):
        raise RuntimeError("FFmpeg is required")


def render_slides() -> list[Path]:
    if SLIDE_DIR.exists():
        shutil.rmtree(SLIDE_DIR)
    SLIDE_DIR.mkdir(parents=True)
    document = fitz.open(PDF)
    rendered: list[Path] = []
    for index, page in enumerate(document):
        pixmap = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), alpha=False)
        raw = SLIDE_DIR / f"raw-{index + 1:02d}.png"
        target = SLIDE_DIR / f"slide-{index + 1:02d}.jpg"
        pixmap.save(raw)
        image = Image.open(raw).convert("RGB")
        canvas = Image.new("RGB", (1920, 1080), "white")
        image.thumbnail((1920, 1080), Image.Resampling.LANCZOS)
        canvas.paste(image, ((1920 - image.width) // 2, (1080 - image.height) // 2))
        canvas.save(target, quality=94, optimize=True)
        raw.unlink()
        rendered.append(target)
    return rendered


def build_slide_video(slides: list[Path]) -> None:
    concat = SLIDE_DIR / "slides.txt"
    lines: list[str] = []
    for slide in slides:
        escaped = str(slide).replace("'", "'\\''")
        lines.extend([f"file '{escaped}'", "duration 6.0"])
    lines.append(f"file '{str(slides[-1]).replace(chr(39), chr(39) + chr(92) + chr(39) + chr(39))}'")
    concat.write_text("\n".join(lines) + "\n", encoding="utf-8")

    command = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-f", "concat", "-safe", "0", "-i", str(concat),
        "-f", "lavfi", "-t", "150", "-i", "anullsrc=r=48000:cl=stereo",
        "-vf", "fps=30,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-c:a", "aac", "-b:a", "128k", "-t", "150", "-movflags", "+faststart",
        str(SLIDES_VIDEO),
    ]
    subprocess.run(command, check=True)


def build_combined_video() -> None:
    filter_graph = (
        "[0:v]scale=1920:1080,setsar=1,fps=30,settb=AVTB,setpts=PTS-STARTPTS[slides];"
        "[1:v]split=2[front][back];"
        "[back]scale=1920:1080:force_original_aspect_ratio=increase,"
        "crop=1920:1080,gblur=sigma=36,eq=brightness=0.12:saturation=0.55[blur];"
        "[front]scale=-2:1000,setsar=1[phone];"
        "[blur][phone]overlay=(W-w)/2:(H-h)/2,setsar=1,"
        "fps=30,settb=AVTB,setpts=PTS-STARTPTS[demo];"
        "[slides][demo]concat=n=2:v=1:a=0[v]"
    )
    command = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-i", str(SLIDES_VIDEO), "-i", str(DEMO),
        "-f", "lavfi", "-t", "240", "-i", "anullsrc=r=48000:cl=stereo",
        "-filter_complex", filter_graph,
        "-map", "[v]", "-map", "2:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "128k", "-t", "240", "-shortest", "-movflags", "+faststart",
        str(COMBINED),
    ]
    subprocess.run(command, check=True)


def main() -> int:
    require_inputs()
    OUTPUT.mkdir(exist_ok=True)
    slides = render_slides()
    if len(slides) != 25:
        print(f"Warning: expected 25 slides, found {len(slides)}")
    build_slide_video(slides)
    build_combined_video()
    SLIDES_VIDEO.unlink(missing_ok=True)
    print(COMBINED)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

