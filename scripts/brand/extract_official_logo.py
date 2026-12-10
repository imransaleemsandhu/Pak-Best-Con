"""
Extracts the official PakBestCon logo (the oval "PAK Bestcon" mark) from the owner-supplied vector PDF
`Related Material/Logo.pdf` into a lossless SVG master. The artwork is copied path-for-path: same
geometry, same colours, same fill rules. Nothing is redrawn; only the surrounding sky-blue flyer
background and the flyer text are left out.

    python scripts/brand/extract_official_logo.py   (needs PyMuPDF: pip install pymupdf)

Output: public/images/brand/logo/pakbestcon-logo-original.svg  (transparent outside the oval)
Then run `npm run brand:build` to derive the web variants and icons from this master.
"""
import pathlib
import sys

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "Related Material" / "Logo.pdf"
OUT = ROOT / "public" / "images" / "brand" / "logo" / "pakbestcon-logo-original.svg"

# Paths of the oval mark on page 1, verified by inspection (bbox + colour):
# 257 black outer oval, 258 white inner oval, 259 yellow swooshes, 260 "Bestcon", 261 "PAK", 262 crescent.
LOGO_PATHS = range(257, 263)
EXPECTED_BBOX = (554, 73, 1176, 433)


def hex_colour(rgb: tuple[float, ...]) -> str:
    return "#" + "".join(f"{round(c * 255):02X}" for c in rgb)


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def path_data(items, ox: float, oy: float) -> str:
    parts: list[str] = []
    current = None
    for it in items:
        kind = it[0]
        if kind == "l":
            p1, p2 = it[1], it[2]
            if current is None or abs(p1.x - current.x) > 1e-3 or abs(p1.y - current.y) > 1e-3:
                parts.append(f"M{fmt(p1.x - ox)} {fmt(p1.y - oy)}")
            parts.append(f"L{fmt(p2.x - ox)} {fmt(p2.y - oy)}")
            current = p2
        elif kind == "c":
            p1, c1, c2, p2 = it[1], it[2], it[3], it[4]
            if current is None or abs(p1.x - current.x) > 1e-3 or abs(p1.y - current.y) > 1e-3:
                parts.append(f"M{fmt(p1.x - ox)} {fmt(p1.y - oy)}")
            parts.append(
                f"C{fmt(c1.x - ox)} {fmt(c1.y - oy)} {fmt(c2.x - ox)} {fmt(c2.y - oy)} {fmt(p2.x - ox)} {fmt(p2.y - oy)}"
            )
            current = p2
        else:
            raise SystemExit(f"Unsupported path item {kind!r}; extend the extractor rather than approximating.")
    parts.append("Z")
    return "".join(parts)


def main() -> None:
    page = pymupdf.open(SOURCE)[0]
    drawings = page.get_drawings()
    logo = [drawings[i] for i in LOGO_PATHS]
    bbox = logo[0]["rect"]
    for d in logo[1:]:
        bbox |= d["rect"]
    if tuple(round(v) for v in bbox) != EXPECTED_BBOX:
        raise SystemExit(f"Logo bbox changed ({bbox}); the PDF is not the one inspected. Re-inspect before extracting.")
    for d in logo:
        if d["type"] != "f" or not d.get("fill"):
            raise SystemExit("Expected filled paths only.")

    ox, oy, w, h = bbox.x0, bbox.y0, bbox.width, bbox.height
    body = []
    for d in logo:
        rule = ' fill-rule="evenodd"' if d.get("even_odd") else ""
        body.append(f'<path fill="{hex_colour(d["fill"])}"{rule} d="{path_data(d["items"], ox, oy)}"/>')
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(w)} {fmt(h)}" width="{fmt(w)}" height="{fmt(h)}"'
        ' role="img" aria-label="PakBestCon"><title>PakBestCon</title>\n'
        "<!-- Official logo, extracted path-for-path from Related Material/Logo.pdf. Do not edit by hand. -->\n"
        + "\n".join(body)
        + "\n</svg>\n"
    )
    OUT.write_text(svg, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({fmt(w)} x {fmt(h)}, {len(svg)} bytes)")


if __name__ == "__main__":
    sys.exit(main())
