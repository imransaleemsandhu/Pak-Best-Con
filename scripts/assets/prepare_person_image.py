"""
Prepares the owner-supplied person photo (Related Material/Background.jpeg, 720x878) for the homepage hero.

Only crops and resizes: no retouching, no generated content, so the person's appearance is unchanged. The crop keeps
the person and leaves out the promotional text printed on the source ("My Future" list, slogan board, desk props).

    python scripts/assets/prepare_person_image.py

Output: public/images/people/proprietor-portrait.webp (4:5, 640x800). The source crop is 306x382 px, so the file is
upscaled ~2x with Lanczos for sharp scaling in the browser; a higher-resolution original would look better.
"""
import pathlib

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "Related Material" / "Background.jpeg"
OUT = ROOT / "public" / "images" / "people" / "proprietor-portrait.webp"
CROP = (212, 92, 518, 474)  # x0, y0, x1, y1 in the 720x878 source; verified visually (no embedded text)


def main() -> None:
    im = Image.open(SOURCE).convert("RGB")
    if im.size != (720, 878):
        raise SystemExit(f"Unexpected source size {im.size}; re-check the crop before regenerating.")
    portrait = im.crop(CROP).resize((640, 800), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    portrait.save(OUT, "WEBP", quality=86, method=6)
    print(f"wrote {OUT.relative_to(ROOT)} {portrait.size} {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
