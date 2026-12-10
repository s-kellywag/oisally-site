#!/usr/bin/env python3
"""Replace third-party images with neutral placeholders of the same size.

The live site shows product screenshots, press photos and event photos that belong to
other people. This public copy keeps each file name and pixel size (so layouts do not
shift) but swaps the picture for a flat card. Run from the repository root:

    python3 scripts/make-image-placeholders.py

Needs Pillow (pip install pillow). The list below is the record of what was swapped;
ASSETS.md explains why.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HOME = Path("src/assets/home")
SWAPPED = [
    "d365-business-qa", "d365-marketing-attribution", "d365-marketing-content-ideas",
    "d365-resource-scheduling", "hololens-2-remote-assist", "logitech-muse-visionos",
    "object-tracking-api-visionos", "psvr-controller-visionos", "realitykit-audio-apis",
    "spatial-scenes", "wwdc-2024-spatial-audio", "siri-ai", "siri-first-use-availability",
    "fmod-global-adoption", "vrcc-australia", "zero-latency-vr", "ossic-headphones",
    "sega-london-2012-credits", "strip-develop-audio-tips", "dts-vr-audio-panel",
    "strip-game-audio-panel", "strip-vrcc-panel", "ossic-booth",
]
BG = (239, 232, 251)
INK = (124, 58, 237)
LABEL = "Image shown on oisally.com"


def placeholder(path: Path) -> None:
    with Image.open(path) as src:
        size = src.size
    img = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(img)
    w, h = size
    inset = max(8, min(w, h) // 20)
    draw.rectangle([inset, inset, w - inset, h - inset], outline=INK, width=max(2, min(w, h) // 200))
    font = ImageFont.load_default(size=max(14, w // 28))
    box = draw.textbbox((0, 0), LABEL, font=font)
    draw.text(((w - (box[2] - box[0])) / 2, (h - (box[3] - box[1])) / 2), LABEL, fill=INK, font=font)
    img.save(path, "JPEG", quality=70)


if __name__ == "__main__":
    for name in SWAPPED:
        placeholder(HOME / f"{name}.jpg")
        print("placeholder:", name)
