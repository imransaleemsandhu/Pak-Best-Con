-- Replace EmailOtp (HMAC codes; never deployed) with the Otp table: bcrypt-hashed codes, verification state and a
-- single-use password-reset authorization. Only short-lived codes lived in EmailOtp, so nothing is migrated.
DROP TABLE "EmailOtp";

CREATE TABLE "Otp" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "purpose" "OtpPurpose" NOT NULL,
    "area" "SessionKind" NOT NULL DEFAULT 'CUSTOMER',
    "otpHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "verifiedAt" TIMESTAMPTZ(3),
    "invalidatedAt" TIMESTAMPTZ(3),
    "resetTokenHash" TEXT,
    "resetExpiresAt" TIMESTAMPTZ(3),
    "consumedAt" TIMESTAMPTZ(3),
    "redirectTo" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Otp_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Otp_resetTokenHash_key" ON "Otp"("resetTokenHash");
CREATE INDEX "Otp_email_purpose_createdAt_idx" ON "Otp"("email", "purpose", "createdAt");
CREATE INDEX "Otp_userId_purpose_idx" ON "Otp"("userId", "purpose");
CREATE INDEX "Otp_createdAt_idx" ON "Otp"("createdAt");

ALTER TABLE "Otp" ADD CONSTRAINT "Otp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
