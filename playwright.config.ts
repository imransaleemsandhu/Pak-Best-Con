import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run against the local dev/prod server on port 3100 (reused when already running).
 * Browsers: the installed Google Chrome by default; set PW_ALL_BROWSERS=1 to add Firefox/WebKit when installed.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure", actionTimeout: 20_000, navigationTimeout: 60_000 },
  projects: [
    { name: "chrome-desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" }, testIgnore: /mobile.spec.ts/ },
    { name: "chrome-mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /mobile\.spec\.ts/ },
    ...(process.env.PW_ALL_BROWSERS
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
  webServer: { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 180_000, env: {
      E2E_RELAX_RATE_LIMITS: "1",
      // Turnstile: off for the regular suite (its iframe keeps `networkidle` from settling); with E2E_TURNSTILE=1 the
      // server gets Cloudflare's official always-pass test keys (refused in production) for tests/e2e/turnstile.spec.ts.
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.E2E_TURNSTILE === "1" ? "1x00000000000000000000AA" : "",
      TURNSTILE_SECRET_KEY: process.env.E2E_TURNSTILE === "1" ? "1x0000000000000000000000000000000AA" : "",
    },
  },
  // Outside the project: artefacts written inside it trigger dev-server recompiles (and 404 reload loops).
  outputDir: join(tmpdir(), "pakbestcon-playwright"),
});
