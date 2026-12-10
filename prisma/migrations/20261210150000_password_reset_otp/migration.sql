-- Password-reset codes share the EmailOtp table with e-mail verification codes.
ALTER TYPE "OtpPurpose" ADD VALUE 'PASSWORD_RESET';

-- Codes are keyed by address as well as user (reset requests for unknown addresses create decoy rows).
ALTER TABLE "EmailOtp" ADD COLUMN "email" TEXT;
UPDATE "EmailOtp" o SET "email" = u."email" FROM "User" u WHERE u."id" = o."userId";
ALTER TABLE "EmailOtp" ALTER COLUMN "email" SET NOT NULL;
ALTER TABLE "EmailOtp" ALTER COLUMN "userId" DROP NOT NULL;
CREATE INDEX "EmailOtp_email_purpose_createdAt_idx" ON "EmailOtp"("email", "purpose", "createdAt");

-- Reserved for a future SMS provider.
ALTER TABLE "CustomerProfile" ADD COLUMN "phoneVerifiedAt" TIMESTAMPTZ(3);
