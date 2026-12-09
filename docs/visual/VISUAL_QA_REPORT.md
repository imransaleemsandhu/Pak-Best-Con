# Visual QA Report

Date: 2026-12-09.

## Assets
- **Inspected:** 24 source files (all images, 44 PDF pages, sampled video frames).
- **Retained / enhanced:** 21 sources → 84 web images in `public/images/` (cropped, UI chrome removed, WebP).
- **Excluded:** S3 (personal portrait), S5 (duplicate), S6 (third-party screenshot).
- **New:** logo system (4 concepts → 1 final, 13 SVG variants, favicons), OG image.
- **Rejected concepts:** B, C, D (reasons in GENERATION_LOG).

## Formats
Logos: SVG (true vectors) + PNG masters. Photographs: WebP, max 2400 px, served through `next/image` (AVIF/WebP,
responsive sizes). Uploads are re-encoded to WebP with metadata stripped.

## Integration checks
- Every storefront page (home, shop, category, product, divisions, division, cart, login, register, forgot password,
  about, contact) loaded at **320, 360, 390, 430, 600, 768, 1024, 1280, 1440, 1920, 2560 px**: HTTP 200, **no
  horizontal overflow, no console errors** (`scripts/qa/shot.mjs`). Screenshots reviewed at 320/390/1440.
- Admin pages loaded at 390 and 1440 with no overflow; tables switch to cards below 768 px.
- Logo checked in header (light), footer/admin (dark) and at favicon size.
- Product rule verified: product pages only show their own images.

## Remaining visual issues
- Product photography is phone-quality and inconsistent in background/angle (needs a studio shoot).
- Maroosh Corporation, Business Consultant and leather garments have no real imagery yet (accent panels used).
- No photographic hero; the hero is a composition of real product photos.
- Third-party brand marks visible on some supplied product photos (boxing sets, one padel cover) were left as-is
  rather than edited; the business should confirm it may show them.
- Safari / iOS were not available for testing (see deployment checklist).
