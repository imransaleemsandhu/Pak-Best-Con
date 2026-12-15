"""
Prepare web-ready images for the "Luxe" theme migration from the owner's "AI Generated Images/" folder.

The originals are never modified (the folder is git-ignored and stays on the developer machine). Output is written to
public/images/theme/ as WebP. Every output is listed with its source and purpose in
docs/reports/PakBestCon_Asset_Audit_Report.md and wired up through src/config/theme-images.ts.

Treatments
  crop   largest crop of the target aspect ratio around a focal point, then a high-quality downscale (never upscaled)
  pad    the whole image placed on a canvas of the target ratio filled with its own edge colour (nothing cropped —
         used where the product must stay complete)
  Every output gets a light unsharp mask after resampling and is saved as WebP q82 (method 6).

Requirements (developer machine only): pip install pillow
Usage (repository root): python scripts/assets/prepare_theme_images.py
"""

from __future__ import annotations

import os
import sys

from PIL import Image, ImageFilter, ImageOps, ImageStat

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "AI Generated Images")
OUT = os.path.join(ROOT, "public", "images", "theme")

# (source file, output name, (width, height), (focal x, focal y), treatment, purpose)
SPECS: list[tuple[str, str, tuple[int, int], tuple[float, float], str, str]] = [
    # Home hero slider (theme .slide-media, square-ish half-width panel; slide background sampled from the edge).
    ("Gemini_Generated_Images (10).jpeg", "hero/hero-group.webp", (1024, 1024), (0.5, 0.5), "crop", "Hero slide 1: the group (admin hero text)"),
    ("Gemini_Generated_Images (5).jpeg", "hero/hero-chemicals.webp", (1024, 1024), (0.5, 0.5), "crop", "Hero slide: Chemicals"),
    ("Gemini_Generated_Images (6).jpeg", "hero/hero-padel.webp", (1024, 1024), (0.5, 0.5), "crop", "Hero slide: Padel"),
    ("Gemini_Generated_Image_b89rbpb89rbpb89r (6).jpeg", "hero/hero-surgical.webp", (1024, 1024), (0.5, 0.5), "crop", "Hero slide: Surgical instruments"),
    ("Gemini_Generated_Image_8gmtic8gmtic8gmt (5).jpeg", "hero/hero-footwear.webp", (1024, 1024), (0.5, 0.5), "crop", "Hero slide: Shoes & leather"),
    # Category circles (theme .cat-circle, 1:1). Stored in Category.imagePath by migration.
    ("Gemini_Generated_Image_b89rbpb89rbpb89r (2).jpeg", "categories/chemicals.webp", (640, 640), (0.5, 0.5), "crop", "Category: Chemicals"),
    ("Gemini_Generated_Image_gh36ddgh36ddgh36.jpeg", "categories/plant-growth-regulators.webp", (640, 640), (0.47, 0.5), "crop", "Category: Plant growth regulators"),
    ("Gemini_Generated_Image_8gmtic8gmtic8gmt (15).jpeg", "categories/technical-grade-chemicals.webp", (640, 640), (0.4, 0.55), "crop", "Category: Technical-grade chemicals"),
    ("Gemini_Generated_Image_8gmtic8gmtic8gmt (4).jpeg", "categories/shoes.webp", (640, 640), (0.5, 0.5), "crop", "Category: Shoes & footwear"),
    ("Gemini_Generated_Image_8gmtic8gmtic8gmt (3).jpeg", "categories/formal-shoes.webp", (640, 640), (0.5, 0.5), "crop", "Category: Formal shoes"),
    ("Gemini_Generated_Image_zaynpczaynpczayn (1).jpeg", "categories/sports-boots.webp", (640, 640), (0.5, 0.5), "crop", "Category: Sports boots"),
    ("Gemini_Generated_Images (9).jpeg", "categories/surgical-instruments.webp", (640, 640), (0.5, 0.5), "crop", "Category: Surgical instruments"),
    ("new images by gemini (23).jpeg", "categories/artery-forceps.webp", (640, 640), (0.5, 0.5), "crop", "Category: Artery forceps"),
    ("new images by gemini (25).jpeg", "categories/surgical-scissors.webp", (640, 640), (0.5, 0.5), "crop", "Category: Surgical scissors"),
    ("new images by gemini (24).jpeg", "categories/needle-holders.webp", (640, 640), (0.5, 0.5), "crop", "Category: Needle holders"),
    ("new images by gemini (18).jpeg", "categories/hollow-ware.webp", (640, 640), (0.5, 0.5), "crop", "Category: Hollow ware"),
    ("new images by gemini (10).jpeg", "categories/ent-beauty-instruments.webp", (640, 640), (0.5, 0.5), "crop", "Category: ENT & beauty instruments"),
    ("Gemini_Generated_Image_8gmtic8gmtic8gmt (9).jpeg", "categories/sports-equipment.webp", (640, 640), (0.5, 0.5), "crop", "Category: Sports equipment"),
    ("new images by gemini (37).jpeg", "categories/padel.webp", (640, 640), (0.5, 0.5), "crop", "Category: Padel rackets"),
    ("Gemini_Generated_Images (7).jpeg", "categories/denim.webp", (640, 640), (0.5, 0.5), "crop", "Category: Denim"),
    # Promotional banners (theme .promo, 3:2) and the mega-menu promo (4:3).
    ("Gemini_Generated_Image_b89rbpb89rbpb89r (1).jpeg", "banners/promo-bulk-custom.webp", (1200, 800), (0.5, 0.5), "crop", "Home promo: bulk & private-label orders"),
    ("Gemini_Generated_Image_b89rbpb89rbpb89r.jpeg", "banners/promo-wholesale-export.webp", (1200, 800), (0.5, 0.5), "crop", "Home promo: wholesale & export"),
    ("Gemini_Generated_Image_mn2gwmmn2gwmmn2g.jpeg", "banners/mega-promo.webp", (800, 600), (0.7, 0.5), "crop", "Header mega menu promo"),
    # Editorial panels.
    ("new images by gemini (16).jpeg", "editorial/surgical-spotlight.webp", (1200, 900), (0.62, 0.5), "crop", "Home surgical spotlight (ink band)"),
    ("Gemini_Generated_Images (10).jpeg", "editorial/group-flatlay-tall.webp", (756, 1176), (0.5, 0.5), "crop", "Sign-in pages photo panel"),
    ("Gemini_Generated_Images (11).jpeg", "editorial/group-flatlay-dark.webp", (1344, 756), (0.5, 0.5), "crop", "About page: the group's product range"),
    # Company (division) page heroes, 16:9. Stored in BusinessDivision.heroImage by migration.
    ("new images by gemini (14).jpeg", "divisions/is-sandhu-surgical.webp", (1344, 756), (0.5, 0.5), "crop", "Division hero: IS Sandhu Surgical"),
    ("Gemini_Generated_Images (4).jpeg", "divisions/pakbestcon-chemicals-general-trading.webp", (1248, 832), (0.5, 0.5), "crop", "Division hero: PakBestCon Chemicals and General Trading"),
    ("Gemini_Generated_Image_f8l6uqf8l6uqf8l6 (5).jpeg", "divisions/rizeem-agricultural-chemicals.webp", (1344, 756), (0.5, 0.5), "crop", "Division hero: Rizeem Agricultural Chemicals"),
    ("Gemini_Generated_Image (6).jpeg", "divisions/momin-essa-denim-garments.webp", (1344, 756), (0.5, 0.5), "crop", "Division hero: Momin Essa Denim Garments"),
    ("Gemini_Generated_Images (12).jpeg", "divisions/pakbestcon-business-consultant.webp", (1138, 640), (0.62, 0.5), "crop", "Division hero: PakBestCon Business Consultant"),
    ("Gemini_Generated_Image_zaynpczaynpczayn.jpeg", "divisions/fs-leather-garments-shoes.webp", (1152, 864), (0.5, 0.5), "crop", "Division hero: FS Leather Garments and Shoes"),
    # Product studio image (the product itself: rose-gold hairdressing scissors in their black pouch), 4:5, uncropped.
    ("Gemini_Generated_Image_z3l6a1z3l6a1z3l6.jpeg", "products/hairdressing-scissors-set-with-pouch-studio.webp", (1200, 1500), (0.5, 0.5), "pad", "Product image: Hairdressing scissors set with pouch"),
]


def edge_colour(im: Image.Image) -> tuple[int, int, int]:
    """Median-ish colour of a 6px border — used to pad and to tint hero slides."""
    w, h = im.size
    strips = [im.crop((0, 0, w, 6)), im.crop((0, h - 6, w, h)), im.crop((0, 0, 6, h)), im.crop((w - 6, 0, w, h))]
    means = [ImageStat.Stat(s).median for s in strips]
    return tuple(int(sum(m[i] for m in means) / len(means)) for i in range(3))  # type: ignore[return-value]


def crop_to(im: Image.Image, ratio: float, fx: float, fy: float) -> Image.Image:
    w, h = im.size
    if w / h > ratio:
        cw, ch = int(round(h * ratio)), h
    else:
        cw, ch = w, int(round(w / ratio))
    left = min(max(0, int(round(fx * w - cw / 2))), w - cw)
    top = min(max(0, int(round(fy * h - ch / 2))), h - ch)
    return im.crop((left, top, left + cw, top + ch))


def pad_to(im: Image.Image, ratio: float) -> Image.Image:
    w, h = im.size
    if abs(w / h - ratio) < 1e-3:
        return im
    cw, ch = (w, int(round(w / ratio))) if w / h > ratio else (int(round(h * ratio)), h)
    canvas = Image.new("RGB", (cw, ch), edge_colour(im))
    canvas.paste(im, ((cw - w) // 2, (ch - h) // 2))
    return canvas


def main() -> int:
    if not os.path.isdir(SRC):
        print(f"Source folder not found: {SRC}", file=sys.stderr)
        return 1
    for name, out, (tw, th), (fx, fy), treatment, purpose in SPECS:
        path = os.path.join(SRC, name)
        im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        ratio = tw / th
        framed = crop_to(im, ratio, fx, fy) if treatment == "crop" else pad_to(im, ratio)
        # Never upscale: keep the framed size when it is smaller than the target.
        scale = min(1.0, tw / framed.width)
        size = (max(1, round(framed.width * scale)), max(1, round(framed.height * scale)))
        result = framed.resize(size, Image.LANCZOS) if scale < 1 else framed
        result = result.filter(ImageFilter.UnsharpMask(radius=1.1, percent=35, threshold=2))
        dest = os.path.join(OUT, out)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        result.save(dest, "WEBP", quality=82, method=6)
        bg = "#%02x%02x%02x" % edge_colour(result)
        print(f"{out}\t{result.width}x{result.height}\t{os.path.getsize(dest) // 1024} KB\tedge {bg}\t<- {name}\t({purpose})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
