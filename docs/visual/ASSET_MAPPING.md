# Asset Mapping

| Website placement | Asset(s) | Source |
|---|---|---|
| Header, footer, admin, auth panels | `brand/logo/pakbestcon-logo-primary.svg`, `-on-dark.svg`, `pakbestcon-symbol-on-dark.svg` | Generated vector |
| Browser tab / home-screen icon | `src/app/icon.svg`, `favicon.ico`, `apple-icon.png` | Generated vector |
| Social sharing (all pages) | `brand/og-default.png` | Generated from logo + real photos |
| Homepage hero stack | `padel/racket-*`, `footwear/tassel-loafer-black`, `chemicals/pgr-bottle-range`, `surgical/general-instruments` | S15, S19–S23, S4, S2 |
| Department cards (chemicals, padel, shoes, surgical, sports, denim, leather) | Category images from the matching folder | Per category (seed / Admin → Categories) |
| Division pages | `heroImage` per company: surgical, PGR range, PGR banner, denim range, loafers; accent panels for divisions without imagery | Seed data, editable in Admin → Companies |
| Product cards & galleries | `ProductImage` rows (one or more per product, ordered) — only images of that product | Seed / Admin → Products |
| IS Sandhu catalogue products | `surgical/*` instrument drawings | S2 |
| PGR products | `chemicals/<product>.webp` + `<product>-panel.webp` | S8–S10 |
| Denim | `garments/denim-*-wash.webp` | S11 |
| Boxing sets / boots | `sports/boxing-set-*`, `footwear/boxing-boots-red` | S12–S14 |
| Uploaded replacements | `/uploads/products/YYYY/MM/<uuid>.webp` (local) or S3 | Admin uploads |

All references are relative to `public/images/` unless stated. No path is broken: every page was loaded at 11 widths
with zero console errors (see VISUAL_QA_REPORT).
