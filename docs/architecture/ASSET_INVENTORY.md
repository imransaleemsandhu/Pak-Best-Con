# Asset Inventory

Audit date: 2026-12-09. Every supplied file was opened and inspected visually (images, every PDF page, and sampled video frames).

Originals live unchanged in `Related Material/`. Web-ready derivatives are produced reproducibly by
`scripts/assets/prepare_images.py` into `public/images/` (WebP, cropped, UI chrome removed). Re-run the script
after replacing any source file.

## 1. Source files

| # | Source file | Dimensions | Visual content | Classification | Used? |
|---|---|---|---|---|---|
| S1 | `Logo.pdf` | 1 page | PakBestCon oval logo (green "PAK", black "Bestcon", yellow swooshes) on a letterhead: "Pak Bestcon Chemicals", proprietor name, Lahore office address, phone, Yahoo e-mail | Brand / corporate letterhead | Logo extracted. Contact details recorded below (not invented) |
| S2 | `Doc1.pdf` | 44 image-only pages | **IS Sandhu "General Surgical Instruments Catalogue"** — cover ("Est. 1979", "Ear, Nose Instruments", "Beauty instruments"), contents, artery forceps, clamps, spring/tissue forceps, scissors (stainless & tungsten carbide), needle holders, towel clips, retractors, dissectors & probes, hollow ware, silicone matting, sterilising baskets, optical fibre cables, index, back cover with Sialkot contact | Surgical — IS Sandhu Surgical division | Yes: logo wordmark, category images, 10 instrument drawings, real product codes & sizes |
| S3 | `Background.jpeg` | 720×878 | Motivational/personal-branding portrait of a person at a desk with a "Chemicals / Agriculture / Business" nameplate | Personal promotional graphic | **Not used** on the site (personal image, not product/brand imagery) |
| S4 | `…9.39.56 PM (1).jpeg` | 704×1037 | Urdu poster "PGRs کا بہترین انتخاب" — PGR selection guide by purpose (roots, flowering, stress, growth, nursery) with a row of 12 product bottles | Agricultural chemicals marketing | Yes (gallery, banner, bottle range) |
| S5 | `…9.39.56 PM (2).jpeg` | 704×1037 | **Byte-identical duplicate** of S4 (same MD5) | Duplicate | No (duplicate) |
| S6 | `…9.39.56 PM (3).jpeg` | 561×1280 | Phone screenshot of a WhatsApp status from a third party ("Numan Chemical") showing a PGR poster | Third-party screenshot | **Not used** (third-party identity) |
| S7 | `…9.39.56 PM.jpeg` | 736×1024 | **"Plant Growth Regulators (PGRs) Price List"** with Pak Bestcon logo, 15 products, per-gram / 25 g / 100 g prices in PKR, phone numbers | Agricultural chemicals — **authoritative pricing** | Yes: product names & prices seeded from this; image offered as price-list download |
| S8 | `…9.39.57 PM.jpeg` | 720×1081 | PGR information panels 1–4: Gibberellic Acid (GA3), DA‑6, NAA, Sodium Nitrophenolate (Urdu benefits + per-acre dosage badge) | Agricultural chemicals | Yes: product illustrations + info panels |
| S9 | `…9.39.57 PM (2).jpeg` | 720×1049 | Panels 5–8: Triacontanol, 6‑BA/BAP, IBA, NATCA | Agricultural chemicals | Yes |
| S10 | `…9.39.57 PM (1).jpeg` | 720×1088 | Panels 9–12: Glycine Betaine, ABA, BNOA, IAA | Agricultural chemicals | Yes |
| S11 | `…9.39.58 PM.jpeg` | 693×477 | Five denim fabric swatches labelled Stone / Tint / Fade / Acid / Mud Wash | Denim garments — Momin Essa Denim | Yes (wash options) |
| S12 | `…9.40.04 PM (1).jpeg` | 702×1600 | Phone screenshot: pink/blue boxing set (gloves, head guard, groin guard) on grass; third-party brand marks visible | Sports equipment (combat) | Yes, UI chrome cropped away |
| S13 | `…9.40.04 PM (2).jpeg` | 702×1600 | Phone screenshot: gold/white leather boxing set; second thumbnail of an all-white set | Sports equipment (combat) | Yes, cropped |
| S14 | `…9.40.04 PM (3).jpeg` | 668×790 | Red leather lace-up boxing boots | Footwear (FS Leather) | Yes |
| S15 | `…9.40.04 PM.jpeg` | 702×1600 | Phone screenshot: black leather tassel loafers on cedar shoe trees + second loafer thumbnail | Footwear (FS Leather) | Yes, cropped |
| S16 | `…9.40.05 PM (1).jpeg` | 708×339 | Two hairdressing/barber scissors sets in black zip pouches | Beauty instruments (IS Sandhu) | Yes |
| S17 | `…9.40.05 PM.jpeg` | 720×598 | Lime/black padel racket with black "CAMEWIN" cover (third-party brand mark) | Padel | Yes |
| S18 | `…9.43.31 PM.jpeg` | 714×535 | Text note: "Pakbestcon manufacture and supplier exporter and General Trading company… denim jeans, leather product, sports equipment, surgical items and agriculture products… +350 items and chemicals" | Corporate copy source | Used as basis for company introduction copy |
| S19 | `…9.46.16 PM.jpeg` | 960×1280 | Carbon racket, black face with pink splash pattern, in cover | Padel | Yes |
| S20 | `…9.46.17 PM.jpeg` | 960×1280 | Same model, blue splash | Padel | Yes |
| S21 | `…9.46.17 PM (1).jpeg` | 960×1280 | Orange splash racket beside black cover | Padel | Yes |
| S22 | `…9.46.17 PM (2).jpeg` | 960×1280 | Orange splash racket on cover (second angle) | Padel | Yes |
| S23 | `…9.46.18 PM.jpeg` | 960×1280 | Orange splash racket in cover | Padel | Yes |
| S24 | `WhatsApp Video …9.46.16 PM.mp4` | 472×856, 265 frames | Hand-held clip of a carbon racket with pink edge guard and a third-party brand print | Padel | Yes: three still frames extracted |

## 2. Derived web assets (`public/images/`)

| Folder | Files | Source |
|---|---|---|
| `brands/` | `pakbestcon-logo.png` (transparent oval), `pakbestcon-mark-512.png`, `is-sandhu-wordmark.webp` | S1, S2 p1 |
| `chemicals/` | 12 product illustrations (`gibberellic-acid`, `da-6`, `naphthalene-acetic-acid`, `sodium-nitrophenolate`, `triacontanol`, `6-benzylaminopurine`, `indole-butyric-acid`, `natca`, `glycine-betaine`, `abscisic-acid`, `bnoa`, `indole-acetic-acid`) + matching `*-panel.webp` supplier info panels, `pgr-overview-poster`, `pgr-banner`, `pgr-bottle-range`, `pgr-price-list` | S4, S7–S10 |
| `padel/` | `racket-lime-with-cover`, `racket-pink-splash`, `racket-blue-splash`, `racket-orange-splash`, `racket-orange-with-cover(-2)`, `racket-carbon-pink-edge-1..3` | S17, S19–S24 |
| `sports/` | `boxing-set-pink-blue`, `boxing-set-gold-white`, `boxing-set-white` | S12, S13 |
| `footwear/` | `tassel-loafer-black(-2)`, `boxing-boots-red` | S14, S15 |
| `garments/` | `denim-wash-range`, `denim-{stone,tint,fade,acid,mud}-wash` | S11 |
| `surgical/` | catalogue cover/back, `general-instruments`, `ent-instruments`, `beauty-instruments`, 10 instrument drawings (Spencer Wells, Rochester‑Pean, Moynihan artery forceps; Mayo & Metzenbaum scissors; Mayo‑Hegar & DeBakey needle holders; kidney dish; instrument tray; lotion bowl), `barber-scissors-set`, `barber-scissors-pouch` | S2, S16 |
| `corporate/` | `company-profile-note` | S18 |

Image-to-product rule: each product only uses images of that exact product type (a chemical never shows a shoe, etc.).
Divisions with no supplied imagery (Maroosh Corporation, PakBestCon Business Consultant, leather garments) use
neutral generated brand panels — **no stock photos and no borrowed images**.

## 3. Facts extracted from the supplied material (used verbatim, not invented)

| Fact | Source | Where used |
|---|---|---|
| PGR product list (15 items) and PKR prices per gram / 25 g / 100 g | S7 | Seed data — real prices; Paclobutrazol has no price → "price on request" |
| IS Sandhu: "General Surgical Instruments Catalogue", "Est. 1979", "Trading for over 45 years", Ear/Nose and Beauty instruments | S2 p1 | IS Sandhu division copy |
| Surgical product codes & sizes (e.g. Spencer Wells SC‑GI/035–042, Mayo Scissors SC‑GI/409–412a, Rochester‑Pean SC‑GI/044–051, Mayo‑Hegar SC‑GI/472, 214–216, Kidney dish SC‑GI/380–383) | S2 pp5, 13, 21, 34 | Product SKUs & size variants |
| Company description (manufacturer, supplier, exporter, general trading; denim, leather, sports, surgical, agriculture; 350+ items) | S18 | Corporate introduction |
| Business phones 0300‑8822924 and 0323‑8808180 | S7, S2 p44, S1 | Site settings "contact phones" (admin-editable) |
| Chemicals office: H. No. 253, Mumddot Block, Mustafa Town, Wahdat Road, Lahore | S1 | Site settings / PakBestCon Chemicals division contact |
| IS Sandhu location: Daska Road, Sialkot, Pakistan | S2 p44 | IS Sandhu division contact |

Not published by design:
- Personal names (proprietor) and third-party e-mail addresses (Yahoo/Gmail addresses on S1 and S2 p44). The project
  brief makes `syedbasitabbas7@gmail.com` the only authorised e-mail contact.
- The per-acre dosage badges and Urdu benefit claims on S8–S10 are supplier marketing. They are shown only as the
  original poster image in the gallery; no handling, dosage or safety instructions are transcribed or invented.
- The surgical catalogue contains pages referencing third-party brands (e.g. product lines and promotional boxes).
  Only generic instrument names, codes and sizes are used; no third-party endorsement is implied.
- Third-party brand marks visible on some sports photos are not used as product names.

## 4. Gaps (requires business input)

- WhatsApp number: **not supplied** — click-to-chat is disabled until `WHATSAPP_NUMBER` (or admin setting) is set.
  The phones above may be WhatsApp-enabled but this has not been confirmed.
- No product photography for: Maroosh Corporation, Business Consultant services, leather garments, general trading goods.
- No prices for padel, footwear, sports, denim and surgical items → seeded as **illustrative sample prices** and
  flagged `isSamplePrice` / "Sample data — requires business approval" in the UI and admin.
- No SDS / technical data sheets for chemicals → product pages state "Technical documentation available on request".
