"""
Publish approved generated images (prisma/studio-images.json) as web assets.

For each entry: take the approved raw candidate from storage/generated/, fit it to 4:5 without cropping the product
(extend the plain studio backdrop by edge replication + soft blend when the image is wider than 4:5; centre-crop
when taller), resize to 1200x1500 and save WebP q82 to public/images/products/<...>.webp.

    python scripts/assets/publish_generated.py
"""

from __future__ import annotations

import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MANIFEST = os.path.join(ROOT, "prisma", "studio-images.json")
W, H = 1200, 1500


def fit_45(im: Image.Image) -> Image.Image:
    w, h = im.size
    target_h = round(w * 5 / 4)
    if h >= target_h:  # taller than 4:5 → centre-crop
        top = (h - target_h) // 2
        return im.crop((0, top, w, top + target_h))
    # wider → extend top/bottom with the backdrop (edge rows), then blur only the added bands
    pad = target_h - h
    a = np.asarray(im)
    out = np.pad(a, ((pad // 2, pad - pad // 2), (0, 0), (0, 0)), mode="edge")
    ext = Image.fromarray(out)
    blurred = ext.filter(ImageFilter.GaussianBlur(24))
    mask = Image.new("L", ext.size, 255)
    mask.paste(0, (0, pad // 2, w, pad // 2 + h))
    mask = mask.filter(ImageFilter.GaussianBlur(12))
    return Image.composite(blurred, ext, mask)


def main() -> None:
    with open(MANIFEST, encoding="utf-8") as f:
        entries = json.load(f)
    for e in entries:
        src = os.path.join(ROOT, e["candidate"])
        dst = os.path.join(ROOT, "public", e["path"].lstrip("/"))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        im = Image.open(src).convert("RGB")
        out = fit_45(im).resize((W, H), Image.LANCZOS)
        out.save(dst, "WEBP", quality=82, method=6)
        print(f"{e['candidate']} -> {e['path']} ({os.path.getsize(dst) // 1024} KB)")


if __name__ == "__main__":
    main()
