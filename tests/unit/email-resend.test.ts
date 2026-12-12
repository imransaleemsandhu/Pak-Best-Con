import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Resend provider (src/lib/email.ts) with fetch mocked: nothing leaves the machine. env() caches its result, so each
 * test re-imports the modules after setting the environment.
 */
async function load(envVars: Record<string, string>) {
  vi.resetModules();
  Object.assign(process.env, envVars);
  return import("@/lib/email");
}

describe("Resend e-mail provider", () => {
  const saved = { ...process.env };
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    process.env = { ...saved };
  });

  it("is selected automatically when RESEND_API_KEY is set and EMAIL_PROVIDER is empty", async () => {
    delete process.env.EMAIL_PROVIDER;
    await load({ RESEND_API_KEY: "re_test" });
    const { emailProviderName } = await import("@/lib/env");
    expect(emailProviderName()).toBe("resend");
  });

  it("posts the message with the sender, bearer key and idempotency key", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "1" }), { status: 200 }));
    const { emailProvider } = await load({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test", EMAIL_FROM: "Shop <shop@example.com>" });
    const result = await emailProvider().send({ to: "a@example.com", subject: "S", text: "T", idempotencyKey: "order-confirmation/42" });

    expect(result).toEqual({ delivered: true });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer re_test");
    expect(headers["Idempotency-Key"]).toBe("order-confirmation/42");
    expect(JSON.parse(init.body as string)).toMatchObject({ from: "Shop <shop@example.com>", to: ["a@example.com"], subject: "S", text: "T" });
  });

  it("reports a refused message as not delivered and logs only status and error class", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ name: "validation_error", message: "You can only send testing emails to your own email address (owner@example.com)" }), { status: 403 }),
    );
    const { emailProvider } = await load({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test" });
    const result = await emailProvider().send({ to: "a@example.com", subject: "Your code 123456", text: "123456", sensitive: true });

    expect(result).toEqual({ delivered: false });
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toContain("403 validation_error");
    expect(logged).not.toMatch(/123456|owner@example\.com|a@example\.com|re_test/);
  });

  it("treats a network failure or timeout as not delivered instead of throwing", async () => {
    fetchMock.mockRejectedValue(Object.assign(new Error("timed out"), { name: "TimeoutError" }));
    const { emailProvider } = await load({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test" });
    await expect(emailProvider().send({ to: "a@example.com", subject: "S", text: "T" })).resolves.toEqual({ delivered: false });
  });

  it("check() accepts a full key and a sending-only key, and rejects an invalid key", async () => {
    const { emailProvider } = await load({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test" });
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 200 }));
    expect(await emailProvider().check!()).toBe(true);
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ name: "restricted_api_key" }), { status: 401 }));
    expect(await emailProvider().check!()).toBe(true);
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ name: "validation_error" }), { status: 401 }));
    expect(await emailProvider().check!()).toBe(false);
  });
});
