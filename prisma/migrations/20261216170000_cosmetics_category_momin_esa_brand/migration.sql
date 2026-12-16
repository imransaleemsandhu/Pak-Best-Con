-- Data migration (2026-12-16, owner request): the "Cosmetics" category and the "Momin Esa" brand.
--
-- Momin Esa is the group's agricultural seeds brand; its products are listed under the category the owner named
-- "Cosmetics" (exact wording kept on purpose). Owner decisions: Momin Esa is a separate brand from the denim brand
-- "Momin Essa" (unchanged), and it belongs to PakBestCon Chemicals & General Trading. No products are created here —
-- the owner adds the seeds in the admin; no certifications, germination figures or other claims are invented.
-- Mirrors prisma/seed-data.ts (same slugs and text) for fresh databases.
--
-- Data only, idempotent and non-destructive: nothing happens on an empty database (the seed creates the same rows);
-- rows are inserted only when their slug is free, so an administrator's later edits are never overwritten.
-- No schema change and no new table, so RLS is unchanged.
DO $$
DECLARE
  div_id text;
  cat_id text;
BEGIN
  SELECT id INTO div_id FROM "BusinessDivision" WHERE slug = 'pakbestcon-chemicals-general-trading';
  IF div_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO "Category" ("id", "slug", "name", "description", "sortOrder", "isActive", "isDepartment", "seoTitle", "seoDescription", "updatedAt")
  VALUES ('cat_cosmetics', 'cosmetics', 'Cosmetics',
          'Agricultural seeds from Momin Esa, the PakBestCon group''s seed brand.',
          8, true, false,
          'Cosmetics — Momin Esa agricultural seeds',
          'Momin Esa agricultural seeds from the PakBestCon group: browse the range, check stock and order online.',
          now())
  ON CONFLICT ("slug") DO NOTHING;

  SELECT id INTO cat_id FROM "Category" WHERE slug = 'cosmetics';
  INSERT INTO "CategoryDivision" ("categoryId", "divisionId") VALUES (cat_id, div_id)
  ON CONFLICT DO NOTHING;

  INSERT INTO "Brand" ("id", "slug", "name", "description", "divisionId", "isActive", "updatedAt")
  VALUES ('brand_momin_esa', 'momin-esa', 'Momin Esa',
          'Momin Esa is the PakBestCon group''s brand for agricultural seeds.',
          div_id, true, now())
  ON CONFLICT ("slug") DO NOTHING;
END $$;
