import "dotenv/config";

/**
 * Integration tests run against the dedicated test database only (TEST_DATABASE_URL, e.g. pakbestcon_test).
 * The development database is never touched: if TEST_DATABASE_URL is missing the integration suites skip.
 */
const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  if (testUrl === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL must differ from DATABASE_URL.");
  process.env.DATABASE_URL = testUrl;
} else {
  delete process.env.DATABASE_URL;
}
process.env.SESSION_SECRET ??= "test-session-secret-test-session-secret-0000";
