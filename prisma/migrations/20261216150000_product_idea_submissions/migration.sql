-- "Submit your product idea / sample": a new enquiry type and a private table for the files sent with it
-- (photos, drawings). Files live in Postgres, never on the public CDN; only the guarded admin route serves them.
ALTER TYPE "EnquiryType" ADD VALUE IF NOT EXISTS 'PRODUCT_IDEA';

-- CreateTable
CREATE TABLE "EnquiryAttachment" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnquiryAttachment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "EnquiryAttachment_bytes_check" CHECK ("bytes" > 0 AND "bytes" <= 4194304)
);

-- CreateIndex
CREATE INDEX "EnquiryAttachment_enquiryId_idx" ON "EnquiryAttachment"("enquiryId");

-- AddForeignKey
ALTER TABLE "EnquiryAttachment" ADD CONSTRAINT "EnquiryAttachment_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same lock-down as every other table (see 20261213170000_lock_down_public_schema).
ALTER TABLE "EnquiryAttachment" ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE "EnquiryAttachment" FROM %I', r);
    END IF;
  END LOOP;
END $$;
