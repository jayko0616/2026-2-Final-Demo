#!/usr/bin/env python3
"""Capture the deterministic FindMe auto demo as a 90-second MP4."""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image
from selenium import webdriver
from selenium.webdriver.chrome.options import Options


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output"
FRAME_DIR = ROOT / "tmp" / "demo-frames"


def wait_for_server(url: str, timeout: float = 10.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return
        except Exception:
            time.sleep(0.15)
    raise RuntimeError(f"Preview server did not become ready: {url}")


def chrome_binary() -> str | None:
    candidates = [
        Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
        Path("/usr/bin/google-chrome"),
        Path("/usr/bin/chromium"),
    ]
    return next((str(path) for path in candidates if path.exists()), None)


def build_driver(width: int, height: int) -> webdriver.Chrome:
    options = Options()
    binary = chrome_binary()
    if binary:
        options.binary_location = binary
    options.add_argument("--headless=new")
    options.add_argument("--hide-scrollbars")
    options.add_argument("--disable-gpu")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--no-sandbox")
    options.add_argument("--force-device-scale-factor=1")
    options.add_argument(f"--window-size={width},{height}")
    driver = webdriver.Chrome(options=options)
    driver.execute_cdp_cmd(
        "Emulation.setDeviceMetricsOverride",
        {
            "width": width,
            "height": height,
            "deviceScaleFactor": 1,
            "mobile": False,
        },
    )
    return driver


def capture_frames(driver: webdriver.Chrome, duration: float, fps: int) -> None:
    if FRAME_DIR.exists():
        shutil.rmtree(FRAME_DIR)
    FRAME_DIR.mkdir(parents=True)
    total = round(duration * fps)
    start = time.perf_counter()

    for index in range(total):
        target = start + index / fps
        remaining = target - time.perf_counter()
        if remaining > 0:
            time.sleep(remaining)
        png = driver.get_screenshot_as_png()
        image = Image.open(__import__("io").BytesIO(png)).convert("RGB")
        if image.size != (676, 1252):
            image = image.resize((676, 1252), Image.Resampling.LANCZOS)
        image.save(FRAME_DIR / f"frame-{index:05d}.jpg", quality=91, optimize=True)
        if index and index % (fps * 15) == 0:
            print(f"Captured {index / fps:.0f}s / {duration:.0f}s", flush=True)


def encode_video(duration: float, fps: int) -> Path:
    OUTPUT.mkdir(exist_ok=True)
    target = OUTPUT / "demo.mp4"
    command = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-framerate", str(fps),
        "-i", str(FRAME_DIR / "frame-%05d.jpg"),
        "-f", "lavfi", "-t", str(duration), "-i", "anullsrc=r=48000:cl=stereo",
        "-vf", "fps=30,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart",
        str(target),
    ]
    subprocess.run(command, check=True)
    return target


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--duration", type=float, default=90.0)
    parser.add_argument("--fps", type=int, default=6)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()

    if not shutil.which("ffmpeg"):
        raise RuntimeError("FFmpeg is required")

    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(args.port), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    base_url = f"http://127.0.0.1:{args.port}"
    driver = None
    try:
        wait_for_server(base_url)
        driver = build_driver(676, 1252)
        driver.get(f"{base_url}/?autoplay=1")
        time.sleep(0.4)
        capture_frames(driver, args.duration, args.fps)
        target = encode_video(args.duration, args.fps)
        print(target)
    finally:
        if driver:
            driver.quit()
        server.terminate()
        try:
            server.wait(timeout=3)
        except subprocess.TimeoutExpired:
            server.kill()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

