# Brand Identity — PakBestCon

## Positioning
A diversified Pakistani group of companies — surgical instruments, chemicals and general trading, agricultural
chemicals, denim, leather garments and footwear, sports equipment and business consulting. The identity must read
as one credible parent company across very different industries, so it avoids industry-specific symbols (no flasks,
leaves or scissors in the master mark).

## Logo system (concept A — "Monogram Bridge")
A P and a B sharing one vertical stem: two businesses built on one foundation. The amber foot of the stem carries the
heritage yellow of the original logo. Built as genuine vector artwork (`scripts/brand/build-logos.ts`, text outlined
with opentype.js so files render without fonts). Spelling verified: **PakBestCon** (P, B, C capitalised).

| File (`public/images/brand/logo/`) | Use |
|---|---|
| `pakbestcon-logo-primary.svg` (+ `-master.png`) | Horizontal logo on light backgrounds |
| `pakbestcon-logo-on-dark.svg` (+ `-master.png`) | Horizontal logo on navy/dark backgrounds |
| `pakbestcon-logo-stacked.svg`, `-stacked-on-dark.svg` | Stacked lockups |
| `pakbestcon-symbol*.svg` (colour, on-dark, black, white) | Standalone symbol |
| `pakbestcon-logo-black.svg`, `pakbestcon-logo-white.svg` | Monochrome versions |
| `pakbestcon-app-icon.svg`, `src/app/icon.svg`, `favicon.ico`, `apple-icon.png` | Favicon / app icon |
| `public/images/brand/og-default.png` (1200×630) | Social sharing image |

All SVGs are real vectors with transparent backgrounds (no embedded rasters).

**Clear space:** at least the width of the symbol's stem on every side. **Minimum size:** symbol 16 px, horizontal logo
96 px wide. Do not recolour the wordmark, add effects, or redraw the symbol for individual divisions.

## Colour
| Token | Hex | Role |
|---|---|---|
| Ink | `#0A1633` | Headings, navy surfaces |
| Brand blue | `#1F4FE0` | Primary actions, links, "Best" in the wordmark |
| Brand strong | `#1238B0` | Hover / pressed |
| Signal amber | `#F2A900` | Heritage accent — highlights only |
| Mist / Cloud / Line | `#F4F7FC` / `#E8EEF8` / `#DCE3EF` | Surfaces and borders |
| Success / Warning / Danger | `#0F8A5F` / `#B86E00` / `#C8283B` | States only |
| WhatsApp | `#1FAF5A` | WhatsApp actions only |

Division accents (used for a thin bar, icon tint and hero wash — never for the parent logo):
Surgical `#0E7C86`, Chemicals & Trading `#1F4FE0`, Rizeem Agri `#2E8B3E`, Maroosh `#5B4BDB`, Momin Essa Denim `#2F5D8C`,
Business Consultant `#B7791F`, FS Leather `#9A4A22`. Editable per company in Admin → Companies.

## Typography
Display: a geometric sans for headings (self-hosted via `next/font`); text: a neutral humanist sans. See
[`DESIGN_SYSTEM.md`](../architecture/DESIGN_SYSTEM.md) for the type scale.

## Image treatment
- Product images sit on a light mist card, `object-contain`, never cropped through the product.
- Real photographs only for products; a product only ever shows images of that product.
- Rounded corners (`--radius-lg`), 1 px line border, soft shadow on hover only.
- No watermarks, fake labels, invented certifications or hazard pictograms.
- Divisions without photography use their accent colour and a subtle grid pattern rather than stock photos.
