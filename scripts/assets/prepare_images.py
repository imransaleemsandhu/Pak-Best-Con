"""
Prepare web-ready images from the supplied business assets in "Related Material/".

The originals are never modified. Output is written to public/images/.
Every output file is listed in docs/architecture/ASSET_INVENTORY.md with its source.

Requirements (developer machine only, not needed at runtime):
    pip install pymupdf pillow opencv-python-headless

Usage (from the repository root):
    python scripts/assets/prepare_images.py
"""

from __future__ import annotations

import os
import sys

import cv2
import pymupdf
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "Related Material")
OUT = os.path.join(ROOT, "public", "images")

WA = "WhatsApp Image 2026-12-08 at {}.jpeg"


def src(name: str) -> str:
    return os.path.join(SRC, name)


def save(img: Image.Image, rel: str, quality: int = 84) -> None:
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    img.save(path, "WEBP", quality=quality, method=6)
    print(f"  wrote {rel} {img.size}")


def crop(path: str, box: tuple[int, int, int, int]) -> Image.Image:
    return Image.open(path).convert("RGB").crop(box)


def pad_square(img: Image.Image, size: int = 1000, bg=(255, 255, 255), margin: float = 0.1) -> Image.Image:
    """Fit an image (typically a line drawing on white) into a padded square canvas."""
    inner = int(size * (1 - 2 * margin))
    im = img.copy()
    scale = min(inner / im.width, inner / im.height)
    im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size), bg)
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    """Centre-crop to the requested aspect ratio, then resize (CSS object-fit: cover)."""
    target = w / h
    if img.width / img.height > target:
        nw = int(img.height * target)
        x = (img.width - nw) // 2
        img = img.crop((x, 0, x + nw, img.height))
    else:
        nh = int(img.width / target)
        y = (img.height - nh) // 2
        img = img.crop((0, y, img.width, y + nh))
    return img.resize((w, h), Image.LANCZOS) if img.width > w else img


def pdf_pages(pdf: str) -> list[Image.Image]:
    doc = pymupdf.open(pdf)
    pages = []
    for page in doc:
        xref = page.get_images(full=True)[0][0]
        info = doc.extract_image(xref)
        tmp = os.path.join(OUT, ".tmp_page." + info["ext"])
        os.makedirs(OUT, exist_ok=True)
        with open(tmp, "wb") as fh:
            fh.write(info["image"])
        pages.append(Image.open(tmp).convert("RGB").copy())
        os.remove(tmp)
    return pages


def brand_logo() -> None:
    print("brand logo")
    doc = pymupdf.open(src("Logo.pdf"))
    page = doc[0]
    zoom = 4
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
    full = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    sx, sy = full.width / 1270, full.height / 952
    box = (int(405 * sx), int(62 * sy), int(866 * sx), int(322 * sy))
    logo = full.crop(box).convert("RGBA")
    mask = Image.new("L", logo.size, 0)
    ImageDraw.Draw(mask).ellipse((2, 2, logo.width - 3, logo.height - 3), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    logo.putalpha(mask)
    logo.thumbnail((900, 900), Image.LANCZOS)
    os.makedirs(os.path.join(OUT, "brands"), exist_ok=True)
    logo.save(os.path.join(OUT, "brands", "pakbestcon-logo.png"), optimize=True)
    print("  wrote brands/pakbestcon-logo.png", logo.size)
    # Small square mark for favicon / app icon generation.
    sq = Image.new("RGBA", (max(logo.size), max(logo.size)), (0, 0, 0, 0))
    sq.paste(logo, ((sq.width - logo.width) // 2, (sq.height - logo.height) // 2), logo)
    sq.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "brands", "pakbestcon-mark-512.png"), optimize=True)
    print("  wrote brands/pakbestcon-mark-512.png")


def chemicals() -> None:
    print("chemicals")
    # Product panels from the supplier PGR posters (numbered 1-12).
    # (slug, panel_top, panel_bottom, illustration_box) measured on the 720px-wide originals.
    # The illustration box deliberately excludes the Urdu dosage badge.
    panels = {
        WA.format("9.39.57 PM"): [  # panels 1-4
            ("gibberellic-acid", 45, 310, (10, 105, 188, 306)),
            ("da-6", 325, 608, (10, 385, 188, 602)),
            ("naphthalene-acetic-acid", 622, 838, (10, 692, 188, 834)),
            ("sodium-nitrophenolate", 850, 1040, (10, 914, 188, 1036)),
        ],
        WA.format("9.39.57 PM (2)"): [  # panels 5-8
            ("triacontanol", 5, 265, (10, 60, 205, 262)),
            ("6-benzylaminopurine", 280, 540, (10, 338, 205, 538)),
            ("indole-butyric-acid", 555, 800, (10, 612, 205, 796)),
            ("natca", 810, 1010, (10, 858, 205, 1006)),
        ],
        WA.format("9.39.57 PM (1)"): [  # panels 9-12
            ("glycine-betaine", 50, 318, (10, 168, 252, 312)),
            ("abscisic-acid", 333, 597, (10, 451, 252, 592)),
            ("bnoa", 607, 851, (10, 725, 252, 846)),
            ("indole-acetic-acid", 862, 1050, (10, 914, 160, 1046)),
        ],
    }
    for fname, items in panels.items():
        im = Image.open(src(fname)).convert("RGB")
        for slug, top, bottom, ill_box in items:
            ill = im.crop(ill_box)
            save(pad_square(ill, 900, bg=(244, 248, 242), margin=0.05), f"chemicals/{slug}.webp")
            # Full information panel (title + supplier notes) as a secondary gallery image.
            save(im.crop((6, top, im.width - 6, bottom)), f"chemicals/{slug}-panel.webp")
    overview = Image.open(src(WA.format("9.39.56 PM (1)"))).convert("RGB")
    save(overview, "chemicals/pgr-overview-poster.webp")
    save(overview.crop((0, 905, overview.width, 1030)), "chemicals/pgr-bottle-range.webp")
    save(cover(overview.crop((0, 0, overview.width, 230)), 1200, 390), "chemicals/pgr-banner.webp")
    save(Image.open(src(WA.format("9.39.56 PM"))).convert("RGB"), "chemicals/pgr-price-list.webp")


def padel() -> None:
    print("padel")
    save(Image.open(src(WA.format("9.40.05 PM"))).convert("RGB"), "padel/racket-lime-with-cover.webp")
    for name, slug in [
        ("9.46.16 PM", "racket-pink-splash"),
        ("9.46.17 PM", "racket-blue-splash"),
        ("9.46.17 PM (1)", "racket-orange-with-cover"),
        ("9.46.17 PM (2)", "racket-orange-with-cover-2"),
        ("9.46.18 PM", "racket-orange-splash"),
    ]:
        im = Image.open(src(WA.format(name))).convert("RGB")
        im.thumbnail((1000, 1000), Image.LANCZOS)
        save(im, f"padel/{slug}.webp")
    cap = cv2.VideoCapture(src("WhatsApp Video 2026-12-08 at 9.46.16 PM.mp4"))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    for idx, frac in enumerate([0.0, 1 / 3, 1 / 6]):
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(total * frac))
        ok, frame = cap.read()
        if ok:
            img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            save(img, f"padel/racket-carbon-pink-edge-{idx + 1}.webp")
    cap.release()


def sports() -> None:
    print("sports / combat")
    save(crop(src(WA.format("9.40.04 PM (1)")), (0, 210, 702, 905)), "sports/boxing-set-pink-blue.webp")
    save(crop(src(WA.format("9.40.04 PM (2)")), (0, 190, 702, 1020)), "sports/boxing-set-gold-white.webp")
    save(crop(src(WA.format("9.40.04 PM (2)")), (10, 1108, 345, 1505)), "sports/boxing-set-white.webp")


def footwear() -> None:
    print("footwear")
    save(crop(src(WA.format("9.40.04 PM")), (0, 215, 702, 890)), "footwear/tassel-loafer-black.webp")
    save(crop(src(WA.format("9.40.04 PM")), (357, 1108, 693, 1444)), "footwear/tassel-loafer-black-2.webp")
    save(Image.open(src(WA.format("9.40.04 PM (3)"))).convert("RGB"), "footwear/boxing-boots-red.webp")


def garments() -> None:
    print("garments / denim")
    im = Image.open(src(WA.format("9.39.58 PM"))).convert("RGB")
    save(im, "garments/denim-wash-range.webp")
    w = im.width / 5
    for i, slug in enumerate(["stone-wash", "tint-wash", "fade-wash", "acid-wash", "mud-wash"]):
        save(im.crop((int(i * w), 0, int((i + 1) * w), im.height)), f"garments/denim-{slug}.webp")


def surgical() -> None:
    print("surgical (IS Sandhu catalogue)")
    pages = pdf_pages(src("Doc1.pdf"))
    p = lambda n: pages[n - 1]  # noqa: E731 - 1-based page helper
    cover_page = p(1)
    save(cover_page.crop((55, 75, 905, 250)), "brands/is-sandhu-wordmark.webp")
    save(cover_page.crop((10, 640, 790, 990)), "surgical/general-instruments.webp")
    save(cover_page.crop((10, 1105, 590, 1600)), "surgical/ent-instruments.webp")
    save(cover_page.crop((600, 1105, 1180, 1600)), "surgical/beauty-instruments.webp")
    save(cover_page, "surgical/catalogue-cover.webp")
    save(p(2), "surgical/general-instruments-cover.webp")
    save(p(44), "surgical/catalogue-back.webp")
    drawings = {
        "spencer-wells-artery-forceps": (5, (455, 540, 785, 690)),
        "rochester-pean-artery-forceps": (5, (445, 166, 782, 345)),
        "moynihan-artery-forceps": (5, (85, 165, 405, 362)),
        "mayo-scissors": (13, (495, 440, 765, 556)),
        "metzenbaum-scissors": (13, (478, 146, 765, 222)),
        "mayo-hegar-needle-holder": (21, (540, 842, 770, 968), [(0, 112, 62, 126)]),
        "debakey-needle-holder": (21, (62, 522, 425, 642), [(0, 92, 100, 120)]),
        "kidney-dish": (34, (190, 128, 390, 245)),
        "instrument-tray": (34, (62, 702, 390, 965)),
        "lotion-bowl": (34, (232, 412, 372, 522)),
    }
    for slug, spec in drawings.items():
        page_no, box = spec[0], spec[1]
        img = p(page_no).crop(box)
        # Optional white-out rectangles (relative to the crop) hide catalogue table bars.
        for rect in (spec[2] if len(spec) > 2 else []):
            ImageDraw.Draw(img).rectangle(rect, fill=(255, 255, 255))
        save(pad_square(img, 1000, margin=0.08), f"surgical/{slug}.webp", quality=88)
    save(crop(src(WA.format("9.40.05 PM (1)")), (0, 0, 708, 339)), "surgical/barber-scissors-set.webp")
    save(pad_square(crop(src(WA.format("9.40.05 PM (1)")), (380, 20, 708, 320)), 900, margin=0.06), "surgical/barber-scissors-pouch.webp")


def corporate() -> None:
    print("corporate")
    save(Image.open(src(WA.format("9.43.31 PM"))).convert("RGB"), "corporate/company-profile-note.webp")


def main() -> int:
    if not os.path.isdir(SRC):
        print(f"Source folder not found: {SRC}", file=sys.stderr)
        return 1
    brand_logo()
    chemicals()
    padel()
    sports()
    footwear()
    garments()
    surgical()
    corporate()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
