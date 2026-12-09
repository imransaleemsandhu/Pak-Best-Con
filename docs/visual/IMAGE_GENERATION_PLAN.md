# Image Generation Plan

## Constraint (stated honestly)
No image-generation model or photo-editing service was available in this development environment. Therefore **no
photorealistic images were generated**. Everything on the site is either a supplied photograph (cropped/re-encoded)
or vector artwork produced by code. Nothing is presented as a photograph that is not one.

## What was produced instead
| Need (brief §4–6) | Delivered | How |
|---|---|---|
| Logo concepts | 4 concepts (`docs/visual/logo-concepts/`) | Vector, code-generated |
| Final logo system + favicon | Full set (see BRAND_IDENTITY) | Vector, `npm run brand:build` |
| Homepage hero | Layered composition of **real product photos** (padel, loafers, PGR range, surgical) with CSS depth | `src/components/home/hero-stack.tsx` |
| Social/OG image | 1200×630 navy panel with logo + 4 real product tiles | `npm run brand:build` |
| Department visuals | Real product photographs per department | `scripts/assets/prepare_images.py` |
| Division visuals | Real photos where supplied; accent-colour panels for Maroosh, Business Consultant | Data in seed / Admin → Companies |
| Product photography | Cropped, reframed, re-encoded originals (identity preserved) | `prepare_images.py` |

## Recommended next steps (when a generation/retouching tool or photographer is available)
1. Studio white-background photography of each SKU (consistent 4:5 framing) — replace via Admin → Products → Images.
2. A wide hero photograph (facility/logistics) with left-side negative space, plus a 4:5 mobile crop.
3. Imagery for Maroosh Corporation, Business Consultant and leather garments — only of the real business/products.
4. Prompts must forbid text, logos, labels and certifications; every result must be checked against the real product.

All replacement images can be uploaded through the admin (validated, re-encoded to WebP, metadata stripped).
