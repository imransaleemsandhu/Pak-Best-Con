-- Denormalised product aggregates for SQL-side price sorting/filtering and availability filtering.
ALTER TABLE "Product" ADD COLUMN "hasStock" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "minPriceMinor" INTEGER;

CREATE INDEX "Product_minPriceMinor_idx" ON "Product"("minPriceMinor");

-- Backfill from active variants.
UPDATE "Product" p SET
  "minPriceMinor" = (SELECT MIN(v."priceMinor") FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive"),
  "hasStock" = EXISTS (SELECT 1 FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive" AND v."priceMinor" IS NOT NULL AND (v."stockQuantity" > 0 OR NOT v."trackInventory"));
