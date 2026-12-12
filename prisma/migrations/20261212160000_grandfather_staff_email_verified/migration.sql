-- Owner decision 2026-12-12: staff accounts (ADMIN/STAFF) that existed before e-mail verification was introduced
-- are treated as verified, so the existing administrator can sign in without an e-mailed code.
-- Data-only; customers are not affected, and accounts created later still verify by e-mail.
UPDATE "User" SET "emailVerifiedAt" = "createdAt"
WHERE "emailVerifiedAt" IS NULL AND "role" IN ('ADMIN', 'STAFF');
