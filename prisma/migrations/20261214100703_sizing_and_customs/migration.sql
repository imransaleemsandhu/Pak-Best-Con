-- CreateEnum
CREATE TYPE "SizeSystem" AS ENUM ('INT', 'UK', 'US', 'EU', 'AU', 'JP', 'CN', 'AGE');

-- CreateEnum
CREATE TYPE "SizeCategory" AS ENUM ('CLOTHING', 'FOOTWEAR', 'CHILDRENS_CLOTHING', 'CHILDRENS_FOOTWEAR', 'ACCESSORIES', 'RINGS', 'OTHER');

-- CreateEnum
CREATE TYPE "SizeAudience" AS ENUM ('MEN', 'WOMEN', 'UNISEX', 'BOYS', 'GIRLS', 'CHILDREN', 'BABY');

-- CreateEnum
CREATE TYPE "SizeChartStatus" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ClassificationStatus" AS ENUM ('UNCLASSIFIED', 'PENDING_REVIEW', 'VERIFIED', 'NOT_APPLICABLE');

-- AlterTable
ALTER TABLE "CartItem" ADD COLUMN     "sizeSystem" "SizeSystem";

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "customsDescription" TEXT,
ADD COLUMN     "customsStatus" "ClassificationStatus",
ADD COLUMN     "hsCode" TEXT,
ADD COLUMN     "materialComposition" TEXT,
ADD COLUMN     "originCountry" TEXT,
ADD COLUMN     "sizeLabel" TEXT,
ADD COLUMN     "sizeSnapshot" JSONB,
ADD COLUMN     "sizeSystem" "SizeSystem";

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "sizeChartId" TEXT,
ADD COLUMN     "sizeSystems" "SizeSystem"[] DEFAULT ARRAY[]::"SizeSystem"[];

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "sizeChartRowId" TEXT;

-- CreateTable
CREATE TABLE "SizeChart" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "SizeCategory" NOT NULL,
    "audience" "SizeAudience" NOT NULL,
    "garmentType" TEXT,
    "systems" "SizeSystem"[],
    "primarySystem" "SizeSystem" NOT NULL,
    "measurementKeys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT,
    "notes" TEXT,
    "status" "SizeChartStatus" NOT NULL DEFAULT 'DRAFT',
    "isSampleData" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMPTZ(3),
    "approvedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SizeChart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeChartRow" (
    "id" TEXT NOT NULL,
    "chartId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SizeChartRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeChartLabel" (
    "rowId" TEXT NOT NULL,
    "system" "SizeSystem" NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "SizeChartLabel_pkey" PRIMARY KEY ("rowId","system")
);

-- CreateTable
CREATE TABLE "SizeChartMeasurement" (
    "rowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "minMm" INTEGER NOT NULL,
    "maxMm" INTEGER NOT NULL,

    CONSTRAINT "SizeChartMeasurement_pkey" PRIMARY KEY ("rowId","key")
);

-- CreateTable
CREATE TABLE "ProductCustomsClassification" (
    "productId" TEXT NOT NULL,
    "hsCode" TEXT,
    "hsEdition" TEXT NOT NULL DEFAULT 'HS2022',
    "classificationTitle" TEXT,
    "customsDescription" TEXT,
    "productType" TEXT,
    "originCountry" TEXT,
    "manufactureCountry" TEXT,
    "materialComposition" TEXT,
    "notes" TEXT,
    "status" "ClassificationStatus" NOT NULL DEFAULT 'UNCLASSIFIED',
    "source" TEXT,
    "verifiedAt" TIMESTAMPTZ(3),
    "verifiedById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ProductCustomsClassification_pkey" PRIMARY KEY ("productId")
);

-- CreateTable
CREATE TABLE "CountryTariffCode" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "source" TEXT,
    "status" "ClassificationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "verifiedAt" TIMESTAMPTZ(3),
    "verifiedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CountryTariffCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SizeChart_category_audience_status_idx" ON "SizeChart"("category", "audience", "status");

-- CreateIndex
CREATE INDEX "SizeChartRow_chartId_sortOrder_idx" ON "SizeChartRow"("chartId", "sortOrder");

-- CreateIndex
CREATE INDEX "ProductCustomsClassification_status_idx" ON "ProductCustomsClassification"("status");

-- CreateIndex
CREATE INDEX "ProductCustomsClassification_hsCode_idx" ON "ProductCustomsClassification"("hsCode");

-- CreateIndex
CREATE UNIQUE INDEX "CountryTariffCode_productId_countryCode_key" ON "CountryTariffCode"("productId", "countryCode");

-- CreateIndex
CREATE INDEX "Product_sizeChartId_idx" ON "Product"("sizeChartId");

-- CreateIndex
CREATE INDEX "ProductVariant_sizeChartRowId_idx" ON "ProductVariant"("sizeChartRowId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_sizeChartId_fkey" FOREIGN KEY ("sizeChartId") REFERENCES "SizeChart"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_sizeChartRowId_fkey" FOREIGN KEY ("sizeChartRowId") REFERENCES "SizeChartRow"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChart" ADD CONSTRAINT "SizeChart_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChartRow" ADD CONSTRAINT "SizeChartRow_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "SizeChart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChartLabel" ADD CONSTRAINT "SizeChartLabel_rowId_fkey" FOREIGN KEY ("rowId") REFERENCES "SizeChartRow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChartMeasurement" ADD CONSTRAINT "SizeChartMeasurement_rowId_fkey" FOREIGN KEY ("rowId") REFERENCES "SizeChartRow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCustomsClassification" ADD CONSTRAINT "ProductCustomsClassification_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCustomsClassification" ADD CONSTRAINT "ProductCustomsClassification_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCustomsClassification" ADD CONSTRAINT "ProductCustomsClassification_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryTariffCode" ADD CONSTRAINT "CountryTariffCode_productId_fkey" FOREIGN KEY ("productId") REFERENCES "ProductCustomsClassification"("productId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryTariffCode" ADD CONSTRAINT "CountryTariffCode_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ───── Integrity checks (the services validate the same rules; the database is the last line of defence) ─────
ALTER TABLE "SizeChart"
  ADD CONSTRAINT "SizeChart_systems_check" CHECK (cardinality("systems") >= 1 AND "primarySystem" = ANY("systems")),
  ADD CONSTRAINT "SizeChart_approval_check" CHECK ("status" <> 'APPROVED' OR ("approvedAt" IS NOT NULL AND "source" IS NOT NULL AND length(btrim("source")) > 0)),
  ADD CONSTRAINT "SizeChart_name_check" CHECK (length(btrim("name")) > 0);
ALTER TABLE "SizeChartLabel"
  ADD CONSTRAINT "SizeChartLabel_label_check" CHECK (length(btrim("label")) BETWEEN 1 AND 24);
ALTER TABLE "SizeChartMeasurement"
  ADD CONSTRAINT "SizeChartMeasurement_range_check" CHECK ("minMm" > 0 AND "maxMm" >= "minMm" AND "maxMm" <= 100000);
ALTER TABLE "ProductCustomsClassification"
  ADD CONSTRAINT "ProductCustomsClassification_hsCode_check" CHECK ("hsCode" IS NULL OR "hsCode" ~ '^[0-9]{6}$'),
  ADD CONSTRAINT "ProductCustomsClassification_originCountry_check" CHECK ("originCountry" IS NULL OR "originCountry" ~ '^[A-Z]{2}$'),
  ADD CONSTRAINT "ProductCustomsClassification_manufactureCountry_check" CHECK ("manufactureCountry" IS NULL OR "manufactureCountry" ~ '^[A-Z]{2}$'),
  ADD CONSTRAINT "ProductCustomsClassification_verified_check" CHECK ("status" <> 'VERIFIED' OR ("hsCode" IS NOT NULL AND "verifiedAt" IS NOT NULL));
ALTER TABLE "CountryTariffCode"
  ADD CONSTRAINT "CountryTariffCode_code_check" CHECK ("code" ~ '^[0-9]{6,14}$'),
  ADD CONSTRAINT "CountryTariffCode_countryCode_check" CHECK ("countryCode" ~ '^[A-Z]{2}$');
ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_hsCode_check" CHECK ("hsCode" IS NULL OR "hsCode" ~ '^[0-9]{6}$');

-- ───── Same lock-down as every other table (see 20261213170000_lock_down_public_schema) ─────
ALTER TABLE "SizeChart" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SizeChartRow" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SizeChartLabel" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SizeChartMeasurement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductCustomsClassification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CountryTariffCode" ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON "SizeChart", "SizeChartRow", "SizeChartLabel", "SizeChartMeasurement", "ProductCustomsClassification", "CountryTariffCode" FROM %I', r);
    END IF;
  END LOOP;
END $$;
