-- Theme migration (2026-12-15): consistent studio photographs for category circles and company page heroes
-- (public/images/theme/, prepared by scripts/assets/prepare_theme_images.py from the owner's AI image set).
-- Data only, idempotent, and non-destructive: a row changes only while it still holds the seeded value (or none),
-- so an image chosen by an administrator is never overwritten. No schema change.

UPDATE "Category" SET "imagePath" = '/images/theme/categories/chemicals.webp' WHERE "slug" = 'chemicals' AND ("imagePath" IS NULL OR "imagePath" = '/images/chemicals/gibberellic-acid.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/plant-growth-regulators.webp' WHERE "slug" = 'plant-growth-regulators' AND ("imagePath" IS NULL OR "imagePath" = '/images/chemicals/indole-butyric-acid.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/technical-grade-chemicals.webp' WHERE "slug" = 'technical-grade-chemicals' AND ("imagePath" IS NULL OR "imagePath" = '/images/chemicals/da-6.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/shoes.webp' WHERE "slug" = 'shoes' AND ("imagePath" IS NULL OR "imagePath" = '/images/footwear/tassel-loafer-black.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/formal-shoes.webp' WHERE "slug" = 'formal-shoes' AND ("imagePath" IS NULL OR "imagePath" = '/images/footwear/tassel-loafer-black-2.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/sports-boots.webp' WHERE "slug" = 'sports-boots' AND ("imagePath" IS NULL OR "imagePath" = '/images/footwear/boxing-boots-red.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/surgical-instruments.webp' WHERE "slug" = 'surgical-instruments' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/general-instruments.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/artery-forceps.webp' WHERE "slug" = 'artery-forceps' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/spencer-wells-artery-forceps.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/surgical-scissors.webp' WHERE "slug" = 'surgical-scissors' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/mayo-scissors.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/needle-holders.webp' WHERE "slug" = 'needle-holders' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/mayo-hegar-needle-holder.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/hollow-ware.webp' WHERE "slug" = 'hollow-ware' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/kidney-dish.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/ent-beauty-instruments.webp' WHERE "slug" = 'ent-beauty-instruments' AND ("imagePath" IS NULL OR "imagePath" = '/images/surgical/beauty-instruments.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/sports-equipment.webp' WHERE "slug" = 'sports-equipment' AND ("imagePath" IS NULL OR "imagePath" = '/images/sports/boxing-set-gold-white.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/padel.webp' WHERE "slug" = 'padel' AND ("imagePath" IS NULL OR "imagePath" = '/images/padel/racket-lime-with-cover.webp');
UPDATE "Category" SET "imagePath" = '/images/theme/categories/denim.webp' WHERE "slug" = 'denim' AND ("imagePath" IS NULL OR "imagePath" = '/images/garments/denim-wash-range.webp');

UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/is-sandhu-surgical.webp' WHERE "slug" = 'is-sandhu-surgical' AND ("heroImage" IS NULL OR "heroImage" = '/images/surgical/general-instruments.webp');
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/pakbestcon-chemicals-general-trading.webp' WHERE "slug" = 'pakbestcon-chemicals-general-trading' AND ("heroImage" IS NULL OR "heroImage" = '/images/chemicals/pgr-bottle-range.webp');
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/rizeem-agricultural-chemicals.webp' WHERE "slug" = 'rizeem-agricultural-chemicals' AND ("heroImage" IS NULL OR "heroImage" = '/images/chemicals/pgr-banner.webp');
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/momin-essa-denim-garments.webp' WHERE "slug" = 'momin-essa-denim-garments' AND ("heroImage" IS NULL OR "heroImage" = '/images/garments/denim-wash-range.webp');
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/pakbestcon-business-consultant.webp' WHERE "slug" = 'pakbestcon-business-consultant' AND "heroImage" IS NULL;
UPDATE "BusinessDivision" SET "heroImage" = '/images/theme/divisions/fs-leather-garments-shoes.webp' WHERE "slug" = 'fs-leather-garments-shoes' AND ("heroImage" IS NULL OR "heroImage" = '/images/footwear/tassel-loafer-black.webp');
