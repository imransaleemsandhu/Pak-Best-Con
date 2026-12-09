# Existing Asset Audit

Audit date: 2026-12-09. Full per-file inventory (24 source files, every PDF page and sampled video frames inspected
visually): [`docs/architecture/ASSET_INVENTORY.md`](../architecture/ASSET_INVENTORY.md). This document summarises the
visual-quality findings and the decision taken for each source.

## Findings

| Source (see inventory) | Quality | Product identity | Decision |
|---|---|---|---|
| S1 `Logo.pdf` — original oval PakBestCon logo | Raster inside PDF, busy colours (green/black/yellow swooshes), weak at small sizes | Brand reference | **Reference only.** New vector logo system created; heritage amber kept as an accent. Extracted PNG retained in `public/images/brands/`. |
| S2 `Doc1.pdf` — IS Sandhu catalogue (44 pages) | Scanned line drawings, clean | Genuine instrument drawings | **Improved**: instrument plates cropped and exported as WebP (`public/images/surgical/`). |
| S3 `Background.jpeg` — personal portrait | Good, but personal/motivational | Not a product | **Excluded** (personal image). |
| S4/S5 PGR selection poster (Urdu) | Good; S5 is a byte-identical duplicate | Real product range | S4 **kept** (banner/gallery); S5 **excluded** (duplicate). |
| S6 third-party WhatsApp status screenshot | Phone UI chrome, third-party identity | Not ours | **Excluded**. |
| S7 PGR price list | Legible | Authoritative names and prices | **Data source** (seed prices); image used in gallery. |
| S8–S10 PGR information panels | Good illustrations with Urdu text | Real products | **Kept/cropped** — one illustration + one info panel per product. |
| S11 denim wash swatches | Small (693×477) but sharp | Real fabrics | **Cropped** into five swatches + a range image. |
| S12/S13 boxing sets (phone screenshots) | UI chrome; third-party marks visible on equipment | Real products | **Cropped** to remove UI chrome; marks on the physical goods left untouched (not edited out or replaced). |
| S14 red boxing boots | Good | Real product | **Kept** (WebP). |
| S15 tassel loafers (screenshot) | UI chrome | Real product | **Cropped**. |
| S16 hairdressing scissors sets | Wide crop | Real product | **Kept**. |
| S17, S19–S23 padel rackets | Good (960×1280) | Real products | **Kept**, reframed to consistent portrait crops. |
| S18 company note | Text screenshot | Corporate copy source | **Reference only** (text facts; unverified "+350 items" claim not used as a statistic). |
| S24 padel video | 472×856 | Real product | Three still frames extracted. |

## Gaps identified
- No imagery for **Maroosh Corporation**, **PakBestCon Business Consultant** or **leather garments**.
- No photographic hero imagery of facilities, logistics or teams.
- No studio white-background product photography; most product photos are phone shots.

How each gap was handled is documented in [IMAGE_GENERATION_PLAN.md](IMAGE_GENERATION_PLAN.md).
