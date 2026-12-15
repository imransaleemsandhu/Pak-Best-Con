-- Data migration (2026-12-15): the owner's PakBestCon shoe photographs ("Pak Best Con/", prepared by
-- scripts/assets/prepare_shoe_images.py into public/images/footwear/ and public/images/theme/).
--
-- 1. Twelve formal-shoe products, one per shoe model photographed; each shows only photographs of that shoe. Mirrors
--    PAKBESTCON_SHOES in prisma/seed-data.ts (same slugs, SKUs, specs and images). Prices and stock copy the black
--    tassel loafers (owner decision) and are flagged isSamplePrice. Sizes EU 39–45 map to the approved men's footwear
--    chart rows of 20261214100800_footwear_size_chart (ensured here with the same definitions).
-- 2. The shoe category circles and the FS Leather company hero switch from the AI set to these photographs.
--
-- Data only, idempotent and non-destructive: nothing happens on an empty database (the seed creates the same rows
-- there); a product is created only when its slug is free, and its specs, images, variants and stock are added only
-- for products this migration created; images change only while they still hold the seeded value (or none), so an
-- administrator's choice is never overwritten. No schema change, no new table.
DO $$
DECLARE
  chart_id CONSTANT text := 'szc_legacy_mens_footwear';
  cat_id text;
  div_id text;
  brand_id text;
BEGIN
  SELECT id INTO cat_id FROM "Category" WHERE slug = 'formal-shoes';
  SELECT id INTO div_id FROM "BusinessDivision" WHERE slug = 'fs-leather-garments-shoes';
  IF cat_id IS NULL OR div_id IS NULL THEN
    RETURN;
  END IF;
  SELECT id INTO brand_id FROM "Brand" WHERE slug = 'fs-leather';

  -- Size chart rows EU 39–45 (identical definition to 20261214100800_footwear_size_chart).
  INSERT INTO "SizeChart" ("id", "name", "category", "audience", "systems", "primarySystem", "measurementKeys", "source", "notes",
                           "status", "isSampleData", "approvedAt", "updatedAt")
  VALUES (chart_id, 'Men''s footwear — EU / UK / US (derived)', 'FOOTWEAR', 'MEN',
          ARRAY['EU', 'UK', 'US']::"SizeSystem"[], 'EU', ARRAY['lastLength'],
          'Derived from the EU Paris-point (2/3 cm per size) and UK/US barleycorn (1/3 inch per size) definitions; US men''s = UK + 1; rounded to the nearest half size.',
          'Brands and lasts can differ by up to half a size. Replace with the manufacturer''s chart when it is available. Last length is the length of the shoe form, not of the foot.',
          'APPROVED', true, now(), now())
  ON CONFLICT ("id") DO NOTHING;

  CREATE TEMP TABLE shoe_sizes ON COMMIT DROP AS
  SELECT s::text AS eu_txt, s::numeric AS eu, s - 39 AS sort FROM generate_series(39, 45) AS s;

  INSERT INTO "SizeChartRow" ("id", "chartId", "sortOrder")
  SELECT chart_id || '_' || eu_txt, chart_id, (eu * 10)::int FROM shoe_sizes
  ON CONFLICT ("id") DO NOTHING;

  INSERT INTO "SizeChartLabel" ("rowId", "system", "label")
  SELECT chart_id || '_' || s.eu_txt, l.system::"SizeSystem", l.label
  FROM shoe_sizes s
  CROSS JOIN LATERAL (SELECT round(((3 * (s.eu * 2 / 3) / 2.54) - 25) * 2) / 2 AS uk) c
  CROSS JOIN LATERAL (VALUES ('EU', trim_scale(s.eu)::text), ('UK', trim_scale(c.uk)::text), ('US', trim_scale(c.uk + 1)::text)) AS l(system, label)
  ON CONFLICT ("rowId", "system") DO NOTHING;

  INSERT INTO "SizeChartMeasurement" ("rowId", "key", "minMm", "maxMm")
  SELECT chart_id || '_' || eu_txt, 'lastLength', round(eu * 20 / 3)::int, round(eu * 20 / 3)::int FROM shoe_sizes
  ON CONFLICT ("rowId", "key") DO NOTHING;

  CREATE TEMP TABLE shoe_src (slug text, code text, name text, short_desc text, descr text, style text, colour text) ON COMMIT DROP;
  INSERT INTO shoe_src VALUES
    ('leather-penny-loafers-tan', 'PENNY-TAN', 'Leather Penny Loafers — Tan',
     'Tan leather penny loafers with a burnished, two-tone finish.',
     'Slip-on penny loafers in tan leather with a burnished finish that deepens towards the toe and heel, a moc-toe seam and a black lining with the PakBestCon insole.',
     'Penny loafer', 'Tan'),
    ('leather-penny-loafers-burgundy', 'PENNY-BUR', 'Leather Penny Loafers — Burgundy',
     'Burgundy leather penny loafers with a polished finish.',
     'Slip-on penny loafers in polished burgundy leather with a saddle strap across the vamp, a moc-toe seam and a black lining with the PakBestCon insole.',
     'Penny loafer', 'Burgundy'),
    ('croc-embossed-horsebit-loafers-red', 'HBIT-CROC-RED', 'Croc-Embossed Horsebit Loafers — Red',
     'Red leather loafers with a croc-embossed vamp and gold-tone horsebit.',
     'Slip-on loafers in red leather with a darker croc-embossed vamp, a gold-tone horsebit across the instep and a black lining with the PakBestCon insole.',
     'Horsebit loafer, croc-embossed vamp', 'Red / burgundy'),
    ('horsebit-loafers-burgundy-web-stripe', 'HBIT-WEB-BUR', 'Horsebit Loafers with Web Stripe — Burgundy',
     'Burgundy leather loafers with a green-and-red web stripe and gold-tone horsebit.',
     'Slip-on loafers in polished burgundy leather with a green-and-red web stripe under a gold-tone horsebit and a black lining with the PakBestCon insole.',
     'Horsebit loafer, web stripe', 'Burgundy'),
    ('leather-tassel-loafers-red', 'TASSEL-RED', 'Leather Tassel Loafers — Red',
     'Red leather tassel loafers with a burnished finish.',
     'Slip-on tassel loafers in red leather, burnished darker at the toe, with leather tassels on the vamp and a black lining with the PakBestCon insole.',
     'Tassel loafer', 'Red'),
    ('woven-leather-tassel-loafers-brown', 'TASSEL-WOV-BRN', 'Woven Leather Tassel Loafers — Brown',
     'Brown tassel loafers in woven leather.',
     'Slip-on tassel loafers with a woven brown leather upper and a smooth leather strap with tassels across the vamp.',
     'Tassel loafer, woven upper', 'Brown'),
    ('double-monk-strap-shoes-burgundy', 'MONK-BUR', 'Double Monk Strap Shoes — Burgundy',
     'Polished burgundy leather shoes with two buckle straps.',
     'Double monk strap shoes in polished burgundy leather with a cap toe, two buckle straps and a black lining with the PakBestCon insole.',
     'Double monk strap, cap toe', 'Burgundy'),
    ('double-monk-strap-shoes-black', 'MONK-BLK', 'Double Monk Strap Shoes — Black',
     'Black leather shoes with two silver-tone buckle straps.',
     'Double monk strap shoes in black leather with two silver-tone buckle straps.',
     'Double monk strap', 'Black'),
    ('brogue-cap-toe-monk-shoes-black', 'MONK-BRG-BLK', 'Brogue Cap-Toe Monk Shoes — Black',
     'Polished black monk strap shoes with a brogued cap toe.',
     'Monk strap shoes in polished black leather with a brogue-punched cap toe and punched edging on the strap.',
     'Monk strap, brogue cap toe', 'Black'),
    ('perforated-lace-up-shoes-black', 'LACE-PERF-BLK', 'Perforated Lace-Up Shoes — Black',
     'Black leather lace-ups with a perforated vamp and polished toe cap.',
     'Lace-up shoes in black leather with a perforated vamp, a polished cap toe, black laces and the PakBestCon insole.',
     'Lace-up, perforated vamp, cap toe', 'Black'),
    ('apron-toe-lace-up-shoes-dark-brown', 'LACE-APR-BRN', 'Apron-Toe Lace-Up Shoes — Dark Brown',
     'Dark brown leather lace-ups with an apron toe.',
     'Lace-up shoes in dark brown leather with an apron-toe seam and brown laces.',
     'Lace-up, apron toe', 'Dark brown'),
    ('wingtip-brogue-oxfords-black', 'BROGUE-BLK', 'Wingtip Brogue Oxfords — Black',
     'Black leather wingtip brogues with full broguing.',
     'Lace-up wingtip brogues in black leather with brogue punching along the wingtip and seams.',
     'Wingtip brogue, lace-up', 'Black');

  CREATE TEMP TABLE shoe_img (slug text, pos int, file text, alt text) ON COMMIT DROP;
  INSERT INTO shoe_img VALUES
    ('leather-penny-loafers-tan', 0, 'leather-penny-loafers-tan.webp', 'Pair of tan leather penny loafers on grass'),
    ('leather-penny-loafers-tan', 1, 'leather-penny-loafers-tan-2.webp', 'Tan penny loafers from above, showing the PakBestCon insole'),
    ('leather-penny-loafers-tan', 2, 'leather-penny-loafers-tan-3.webp', 'Tan penny loafers propped against a wall, side view'),
    ('leather-penny-loafers-burgundy', 0, 'leather-penny-loafers-burgundy.webp', 'Pair of burgundy leather penny loafers on grass with autumn leaves'),
    ('leather-penny-loafers-burgundy', 1, 'leather-penny-loafers-burgundy-2.webp', 'Burgundy penny loafers held up, close-up of the strap and toe'),
    ('croc-embossed-horsebit-loafers-red', 0, 'croc-embossed-horsebit-loafers-red.webp', 'Red croc-embossed horsebit loafers, close-up of the gold-tone bit'),
    ('croc-embossed-horsebit-loafers-red', 1, 'croc-embossed-horsebit-loafers-red-2.webp', 'Pair of red croc-embossed horsebit loafers side by side on grass'),
    ('horsebit-loafers-burgundy-web-stripe', 0, 'horsebit-loafers-burgundy-web-stripe.webp', 'Pair of burgundy horsebit loafers with a green-and-red web stripe, resting on a wooden post'),
    ('leather-tassel-loafers-red', 0, 'leather-tassel-loafers-red.webp', 'Pair of red leather tassel loafers hanging from a wooden fence'),
    ('woven-leather-tassel-loafers-brown', 0, 'woven-leather-tassel-loafers-brown.webp', 'Brown woven leather tassel loafer on grass, side view'),
    ('double-monk-strap-shoes-burgundy', 0, 'double-monk-strap-shoes-burgundy.webp', 'Pair of burgundy double monk strap shoes on brick paving'),
    ('double-monk-strap-shoes-black', 0, 'double-monk-strap-shoes-black.webp', 'Black double monk strap shoes, close-up of the silver-tone buckles'),
    ('brogue-cap-toe-monk-shoes-black', 0, 'brogue-cap-toe-monk-shoes-black.webp', 'Toes of black monk strap shoes with brogued cap toes on grass'),
    ('perforated-lace-up-shoes-black', 0, 'perforated-lace-up-shoes-black.webp', 'Pair of black perforated lace-up shoes on a wooden bench'),
    ('perforated-lace-up-shoes-black', 1, 'perforated-lace-up-shoes-black-2.webp', 'Black perforated lace-up shoes, close-up of the toe cap and laces'),
    ('apron-toe-lace-up-shoes-dark-brown', 0, 'apron-toe-lace-up-shoes-dark-brown.webp', 'Pair of dark brown apron-toe lace-up shoes on a white background'),
    ('wingtip-brogue-oxfords-black', 0, 'wingtip-brogue-oxfords-black.webp', 'Pair of black wingtip brogue oxfords on a white background');

  CREATE TEMP TABLE shoe_new (id text, slug text, code text) ON COMMIT DROP;
  WITH ins AS (
    INSERT INTO "Product" ("id", "slug", "name", "shortDescription", "description", "status", "isFeatured", "isSampleData",
                           "isSamplePrice", "variantLabel", "categoryId", "divisionId", "brandId", "sizeChartId", "sizeSystems",
                           "createdAt", "updatedAt")
    SELECT 'pbc_shoe_' || replace(s.slug, '-', '_'), s.slug, s.name, s.short_desc, s.descr, 'ACTIVE', false, false,
           true, 'Size', cat_id, div_id, brand_id, chart_id, ARRAY['EU', 'UK', 'US']::"SizeSystem"[], now(), now()
    FROM shoe_src s
    ON CONFLICT ("slug") DO NOTHING
    RETURNING "id", "slug"
  )
  INSERT INTO shoe_new SELECT ins.id, ins.slug, s.code FROM ins JOIN shoe_src s ON s.slug = ins.slug;

  INSERT INTO "ProductSpecification" ("id", "productId", "label", "value", "sortOrder")
  SELECT n.id || '_spec_' || sp.ord, n.id, sp.label, sp.value, sp.ord
  FROM shoe_new n
  JOIN shoe_src s ON s.slug = n.slug
  CROSS JOIN LATERAL (VALUES (0, 'Upper', 'Leather'), (1, 'Style', s.style), (2, 'Colour', s.colour), (3, 'Sizes', 'EU 39–45'))
    AS sp(ord, label, value);

  INSERT INTO "MediaAsset" ("id", "storageKey", "driver", "url", "mimeType", "bytes", "width", "height", "alt", "createdAt")
  SELECT 'pbc_shoe_media_' || replace(replace(i.file, '.webp', ''), '-', '_'), 'static/images/footwear/' || i.file, 'STATIC',
         '/images/footwear/' || i.file, 'image/webp', 0, 1080, 1080, i.alt, now()
  FROM shoe_img i
  ON CONFLICT ("storageKey") DO NOTHING;

  INSERT INTO "ProductImage" ("id", "productId", "mediaId", "alt", "position")
  SELECT n.id || '_img_' || i.pos, n.id, m.id, i.alt, i.pos
  FROM shoe_new n
  JOIN shoe_img i ON i.slug = n.slug
  JOIN "MediaAsset" m ON m."storageKey" = 'static/images/footwear/' || i.file;

  INSERT INTO "ProductVariant" ("id", "productId", "sku", "label", "options", "priceMinor", "stockQuantity", "lowStockThreshold",
                                "trackInventory", "isActive", "sortOrder", "sizeChartRowId", "createdAt", "updatedAt")
  SELECT n.id || '_' || z.eu_txt, n.id, 'FSL-' || n.code || '-' || z.eu_txt, 'EU ' || z.eu_txt, '{}'::jsonb, 1250000, 6, 5,
         true, true, z.sort, chart_id || '_' || z.eu_txt, now(), now()
  FROM shoe_new n CROSS JOIN shoe_sizes z
  ON CONFLICT ("sku") DO NOTHING;

  INSERT INTO "InventoryMovement" ("id", "variantId", "delta", "balance", "reason", "note", "createdAt")
  SELECT v.id || '_initial', v.id, v."stockQuantity", v."stockQuantity", 'INITIAL', 'Sample stock (shoe range migration)', now()
  FROM "ProductVariant" v
  JOIN shoe_new n ON n.id = v."productId"
  WHERE v."stockQuantity" > 0
    AND NOT EXISTS (SELECT 1 FROM "InventoryMovement" m WHERE m."variantId" = v.id);

  -- Denormalised aggregates (same rule as services/catalog/aggregates.ts).
  UPDATE "Product" p SET
    "minPriceMinor" = (SELECT MIN(v."priceMinor") FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive"),
    "hasStock" = EXISTS (SELECT 1 FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive"
      AND v."priceMinor" IS NOT NULL AND (v."stockQuantity" > 0 OR NOT v."trackInventory"))
  WHERE p.id IN (SELECT id FROM shoe_new);
END $$;

UPDATE "Category" SET "imagePath" = '/images/theme/categories/shoes-photo.webp'
WHERE "slug" = 'shoes' AND ("imagePath" IS NULL OR "imagePath" = '/images/theme/categories/shoes.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/formal-shoes-photo.webp'
WHERE "slug" = 'formal-shoes' AND ("imagePath" IS NULL OR "imagePath" = '/images/theme/categories/formal-shoes.webp');
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/fs-leather-garments-shoes-photo.webp'
WHERE "slug" = 'fs-leather-garments-shoes' AND ("heroImage" IS NULL OR "heroImage" = '/images/theme/divisions/fs-leather-garments-shoes.webp');
