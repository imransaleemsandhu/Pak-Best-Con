-- Theme migration (2026-12-15): attach the approved studio photo of the hairdressing scissors set (from the owner's
-- AI image set, depicting this exact product: two rose-gold scissors in a black zip pouch) as its first image.
-- Data only and idempotent: the media row is created once (unique storageKey); the product image is added only when
-- the product exists and does not already have this photo. Existing images keep their order behind it.
-- Mirrors prisma/studio-images.json (job "theme-ai-set"), so environments without `assets:attach-studio` match.

INSERT INTO "MediaAsset" ("id", "storageKey", "driver", "url", "mimeType", "bytes", "width", "height", "alt", "createdAt")
VALUES (
  'theme_scissors_set_studio',
  'static/images/theme/products/hairdressing-scissors-set-with-pouch-studio.webp',
  'STATIC',
  '/images/theme/products/hairdressing-scissors-set-with-pouch-studio.webp',
  'image/webp', 0, 1200, 1500,
  'Rose-gold hairdressing scissors and thinning scissors in a black zip pouch',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("storageKey") DO NOTHING;

WITH target AS (
  SELECT p."id" AS product_id, m."id" AS media_id
  FROM "Product" p
  JOIN "MediaAsset" m ON m."storageKey" = 'static/images/theme/products/hairdressing-scissors-set-with-pouch-studio.webp'
  WHERE p."slug" = 'hairdressing-scissors-set-with-pouch'
    AND NOT EXISTS (SELECT 1 FROM "ProductImage" pi WHERE pi."productId" = p."id" AND pi."mediaId" = m."id")
),
shifted AS (
  UPDATE "ProductImage" pi SET "position" = pi."position" + 1
  FROM target t WHERE pi."productId" = t.product_id
  RETURNING pi."id"
)
INSERT INTO "ProductImage" ("id", "productId", "mediaId", "alt", "position")
SELECT 'theme_scissors_set_studio_img', t.product_id, t.media_id,
       'Rose-gold hairdressing scissors and thinning scissors in a black zip pouch', 0
FROM target t;
