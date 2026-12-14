-- Data migration: legacy footwear products (variant selector "Size (EU)", EU size in options.size) become variants
-- mapped to rows of an approved, sample-flagged men's footwear chart. The UK/US values are computed with exactly the
-- definitions the storefront used before (src/lib/sizing/legacy.ts): last length = EU × 2/3 cm,
-- UK = 3 × last length (in) − 25 rounded to the nearest half size, US men's = UK + 1.
-- Idempotent (deterministic ids, ON CONFLICT, only unmapped variants); prisma/seed.ts runs this file after seeding.
DO $$
DECLARE
  chart_id CONSTANT text := 'szc_legacy_mens_footwear';
BEGIN
  CREATE TEMP TABLE legacy_footwear ON COMMIT DROP AS
  SELECT p.id
  FROM "Product" p
  WHERE lower(replace(coalesce(p."variantLabel", ''), ' ', '')) = 'size(eu)'
    AND p."sizeChartId" IS NULL
    AND EXISTS (SELECT 1 FROM "ProductVariant" v WHERE v."productId" = p.id)
    AND NOT EXISTS (
      SELECT 1 FROM "ProductVariant" v
      WHERE v."productId" = p.id
        AND NOT (coalesce(v.options->>'size', '') ~ '^[0-9]{2}(\.5)?$' AND (v.options->>'size')::numeric BETWEEN 30 AND 52)
    );

  IF NOT EXISTS (SELECT 1 FROM legacy_footwear) THEN
    RETURN;
  END IF;

  INSERT INTO "SizeChart" ("id", "name", "category", "audience", "systems", "primarySystem", "measurementKeys", "source", "notes",
                           "status", "isSampleData", "approvedAt", "updatedAt")
  VALUES (chart_id, 'Men''s footwear — EU / UK / US (derived)', 'FOOTWEAR', 'MEN',
          ARRAY['EU', 'UK', 'US']::"SizeSystem"[], 'EU', ARRAY['lastLength'],
          'Derived from the EU Paris-point (2/3 cm per size) and UK/US barleycorn (1/3 inch per size) definitions; US men''s = UK + 1; rounded to the nearest half size.',
          'Brands and lasts can differ by up to half a size. Replace with the manufacturer''s chart when it is available. Last length is the length of the shoe form, not of the foot.',
          'APPROVED', true, now(), now())
  ON CONFLICT ("id") DO NOTHING;

  CREATE TEMP TABLE legacy_sizes ON COMMIT DROP AS
  SELECT DISTINCT v.options->>'size' AS eu_txt, (v.options->>'size')::numeric AS eu
  FROM "ProductVariant" v
  WHERE v."productId" IN (SELECT id FROM legacy_footwear);

  INSERT INTO "SizeChartRow" ("id", "chartId", "sortOrder")
  SELECT chart_id || '_' || replace(eu_txt, '.', '_'), chart_id, (eu * 10)::int FROM legacy_sizes
  ON CONFLICT ("id") DO NOTHING;

  INSERT INTO "SizeChartLabel" ("rowId", "system", "label")
  SELECT chart_id || '_' || replace(s.eu_txt, '.', '_'), l.system::"SizeSystem", l.label
  FROM legacy_sizes s
  CROSS JOIN LATERAL (SELECT round(((3 * (s.eu * 2 / 3) / 2.54) - 25) * 2) / 2 AS uk) c
  CROSS JOIN LATERAL (VALUES ('EU', trim_scale(s.eu)::text), ('UK', trim_scale(c.uk)::text), ('US', trim_scale(c.uk + 1)::text)) AS l(system, label)
  ON CONFLICT ("rowId", "system") DO NOTHING;

  INSERT INTO "SizeChartMeasurement" ("rowId", "key", "minMm", "maxMm")
  SELECT chart_id || '_' || replace(eu_txt, '.', '_'), 'lastLength', round(eu * 20 / 3)::int, round(eu * 20 / 3)::int FROM legacy_sizes
  ON CONFLICT ("rowId", "key") DO NOTHING;

  UPDATE "ProductVariant" v
  SET "sizeChartRowId" = chart_id || '_' || replace(v.options->>'size', '.', '_'),
      "options" = v.options - 'size'
  WHERE v."productId" IN (SELECT id FROM legacy_footwear) AND v."sizeChartRowId" IS NULL;

  UPDATE "Product" p
  SET "sizeChartId" = chart_id, "sizeSystems" = ARRAY['EU', 'UK', 'US']::"SizeSystem"[], "variantLabel" = 'Size'
  WHERE p.id IN (SELECT id FROM legacy_footwear);
END $$;
