import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { verifyTurnstile } from "@/lib/turnstile";

const SECRET = "0x4AAAAAAAunit-test-secret";

function mockSiteverify(body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function rejection(p: Promise<unknown>): Promise<AppError> {
  const error = await p.then(() => null, (e: unknown) => e);
  expect(error).toBeInstanceOf(AppError);
  return error as AppError;
}

describe("verifyTurnstile", () => {
  beforeEach(() => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", SECRET);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("accepts a token Cloudflare confirms, sending secret, token, IP and an idempotency key", async () => {
    const fetchMock = mockSiteverify({ success: true, action: "login", hostname: "localhost" });
    await expect(verifyTurnstile("tok", "203.0.113.9", "login")).resolves.toBeUndefined();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const sent = init.body as URLSearchParams;
    expect(sent.get("secret")).toBe(SECRET);
    expect(sent.get("response")).toBe("tok");
    expect(sent.get("remoteip")).toBe("203.0.113.9");
    expect(sent.get("idempotency_key")).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("refuses a missing token without calling Cloudflare", async () => {
    const fetchMock = mockSiteverify({ success: true });
    const error = await rejection(verifyTurnstile(null, "1.1.1.1", "register"));
    expect(error.code).toBe("VALIDATION");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a token Cloudflare rejects (expired, reused or forged)", async () => {
    mockSiteverify({ success: false, "error-codes": ["timeout-or-duplicate"] });
    expect((await rejection(verifyTurnstile("used", "1.1.1.1", "login"))).code).toBe("VALIDATION");
  });

  it("refuses a token issued for a different form", async () => {
    mockSiteverify({ success: true, action: "enquiry" });
    expect((await rejection(verifyTurnstile("tok", "1.1.1.1", "admin-login"))).code).toBe("VALIDATION");
  });

  it("fails closed when Cloudflare cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timeout", "TimeoutError"))));
    expect((await rejection(verifyTurnstile("tok", "1.1.1.1", "login"))).code).toBe("UNAVAILABLE");
  });

  it("skips the check in development when no secret is configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const fetchMock = mockSiteverify({ success: false });
    await expect(verifyTurnstile(null, "1.1.1.1", "login")).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses protected requests in production when the secret is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect((await rejection(verifyTurnstile("tok", "1.1.1.1", "login"))).code).toBe("UNAVAILABLE");
  });

  it("refuses Cloudflare's always-pass test secret in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA");
    const fetchMock = mockSiteverify({ success: true });
    expect((await rejection(verifyTurnstile("tok", "1.1.1.1", "login"))).code).toBe("UNAVAILABLE");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
