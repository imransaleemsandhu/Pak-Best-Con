"""
Prepare the owner's PakBestCon shoe photographs ("Pak Best Con/", git-ignored) for the website.

The originals are never modified. Product photos go to public/images/footwear/<product-slug>[-n].webp (square, at the
source's 1080 px — never upscaled); editorial crops for the shoe category circles, the FS Leather company hero and the
homepage footwear slide go to public/images/theme/. Every output is listed in docs/architecture/ASSET_INVENTORY.md.

Each product only shows photographs of that exact shoe (same model and colour). Three source files are byte-identical
copies (shoe 15 = shoe 10; shoe 16 = shoe 17 = shoe 13) and are not used.

Requirements (developer machine only): pip install pillow
Usage (from the repository root): python scripts/assets/prepare_shoe_images.py
"""

from __future__ import annotations

import os

from PIL import Image, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "Pak Best Con")
OUT = os.path.join(ROOT, "public", "images")

WA = "WhatsApp Image 2026-12-15 at {}.jpeg"
SHOE = "Pak Best Con shoe {}.jpg"

# product slug -> source photos, first one is the card/cover photo. Must match prisma/seed-data.ts and the
# 20261215120000_pakbestcon_shoe_range migration.
PRODUCTS: dict[str, list[str]] = {
    "leather-penny-loafers-tan": [SHOE.format("03"), SHOE.format("02"), WA.format("5.59.25 PM")],
    "leather-penny-loafers-burgundy": [SHOE.format("06"), SHOE.format("14")],
    "croc-embossed-horsebit-loafers-red": [SHOE.format("07"), SHOE.format("11")],
    "horsebit-loafers-burgundy-web-stripe": [SHOE.format("13")],
    "leather-tassel-loafers-red": [SHOE.format("10")],
    "woven-leather-tassel-loafers-brown": [WA.format("5.59.24 PM (3)")],
    "double-monk-strap-shoes-burgundy": [SHOE.format("12")],
    "double-monk-strap-shoes-black": [WA.format("5.59.21 PM")],
    "brogue-cap-toe-monk-shoes-black": [WA.format("5.59.24 PM (1)")],
    "perforated-lace-up-shoes-black": [SHOE.format("05"), SHOE.format("04")],
    "apron-toe-lace-up-shoes-dark-brown": [WA.format("5.59.20 PM")],
    "wingtip-brogue-oxfords-black": [WA.format("5.59.22 PM")],
}

# (source, output path under public/images, width, height)
EDITORIAL = [
    (SHOE.format("02"), "theme/categories/shoes-photo.webp", 640, 640),
    (SHOE.format("12"), "theme/categories/formal-shoes-photo.webp", 640, 640),
    (SHOE.format("11"), "theme/divisions/fs-leather-garments-shoes-photo.webp", 1080, 810),
    (SHOE.format("03"), "theme/hero/hero-footwear-photo.webp", 1024, 1024),
]


def load(name: str) -> Image.Image:
    return ImageOps.exif_transpose(Image.open(os.path.join(SRC, name))).convert("RGB")


def save(img: Image.Image, rel: str) -> None:
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "WEBP", quality=84, method=6)
    print(f"  wrote {rel} {img.size} {os.path.getsize(path) // 1024} KB")


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    """Centre-crop to the requested aspect ratio, then downscale (never upscale)."""
    target = w / h
    if img.width / img.height > target:
        nw = round(img.height * target)
        img = img.crop(((img.width - nw) // 2, 0, (img.width - nw) // 2 + nw, img.height))
    else:
        nh = round(img.width / target)
        img = img.crop((0, (img.height - nh) // 2, img.width, (img.height - nh) // 2 + nh))
    if img.width > w:
        img = img.resize((w, h), Image.LANCZOS)
    return img


def main() -> None:
    print("products")
    for slug, files in PRODUCTS.items():
        for i, name in enumerate(files):
            img = load(name)
            if img.width > 1080:
                img = cover(img, 1080, 1080)
            save(img, f"footwear/{slug}{'' if i == 0 else f'-{i + 1}'}.webp")
    print("editorial")
    for name, rel, w, h in EDITORIAL:
        save(cover(load(name), w, h), rel)


if __name__ == "__main__":
    main()
