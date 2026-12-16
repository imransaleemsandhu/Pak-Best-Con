-- "Tell us what you need" sourcing requests: a new enquiry type and a column for their structured fields.
-- No new table, so RLS settings are unchanged (Enquiry already has RLS enabled and no anon/authenticated grants).
ALTER TYPE "EnquiryType" ADD VALUE IF NOT EXISTS 'SOURCING';
ALTER TABLE "Enquiry" ADD COLUMN IF NOT EXISTS "details" JSONB;
