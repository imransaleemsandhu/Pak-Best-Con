import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

/**
 * One-time codes on the `Otp` table: registration e-mail verification (service level) and the forgot-password
 * APIs (route handlers called with real Requests). Mail goes to a temporary outbox (EMAIL_PROVIDER=outbox), so the
 * test reads the code exactly as a user reads the e-mail.
 */
const OUTBOX = mkdtempSync(path.join(os.tmpdir(), "pbc-otp-test-"));
process.env.EMAIL_PROVIDER = "outbox";
process.env.EMAIL_OUTBOX_DIR = OUTBOX;

const hasDb = Boolean(process.env.DATABASE_URL);
const ORIGIN = "http://localhost:3000";

describe.skipIf(!hasDb)("e-mail one-time codes", async () => {
  const { db } = await import("@/lib/db");
  const { OTP_POLICY, maskEmail, purgeStaleOtps } = await import("@/services/otp");
  const ev = await import("@/services/email-verification");
  const { registerCustomer } = await import("@/services/auth");
  const { hashPassword, verifyPassword } = await import("@/lib/auth/password");
  const { hashToken } = await import("@/lib/auth/tokens");
  const generate = (await import("@/app/api/auth/generate-otp/route")).POST;
  const verify = (await import("@/app/api/auth/verify-otp/route")).POST;
  const reset = (await import("@/app/api/auth/reset-password/route")).POST;

  const tag = randomUUID().slice(0, 8);
  const users: string[] = [];
  const emails: string[] = [];
  let ipSeq = 0;
  const ip = () => `10.${tag.charCodeAt(0)}.${Math.floor(ipSeq / 250)}.${ipSeq++ % 250}`;
  const address = () => {
    const e = `otp-${tag}-${emails.length}@example.com`;
    emails.push(e);
    return e;
  };

  async function user(role: "CUSTOMER" | "STAFF" = "CUSTOMER", password?: string) {
    const u = await db.user.create({ data: { email: address(), name: "OTP Tester", passwordHash: password ? await hashPassword(password) : "x", role } });
    users.push(u.id);
    return u;
  }
  function mails(to: string) {
    return readdirSync(OUTBOX).filter((f) => f.includes(to.replace(/[^a-z0-9@._-]/gi, "_"))).sort();
  }
  /** Latest e-mail to `to` (outbox), with the code as the user would read it. */
  function lastMail(to: string) {
    const files = mails(to);
    const msg = JSON.parse(readFileSync(path.join(OUTBOX, files.at(-1)!), "utf8")) as { subject: string; text: string; html: string; sensitive: boolean };
    return { ...msg, code: /code is: (\d{6})/.exec(msg.text)![1]!, count: files.length };
  }
  const wrongFor = (code: string) => (code === "000000" ? "111111" : "000000");
  /** Lift the 60 s resend cooldown (tests do not wait in real time). */
  async function skipCooldown(email: string) {
    await db.otp.updateMany({ where: { email }, data: { createdAt: new Date(Date.now() - 61_000) } });
  }
  /** Call a route handler as the browser does (same-origin JSON POST from a distinct client IP). */
  async function call(handler: (r: Request) => Promise<Response>, body: unknown, opts: { origin?: string | null; ip?: string } = {}) {
    const headers: Record<string, string> = { "content-type": "application/json", host: "localhost:3000", "x-forwarded-for": opts.ip ?? ip() };
    if (opts.origin !== null) headers.origin = opts.origin ?? ORIGIN;
    const res = await handler(new Request(`${ORIGIN}/api/auth/x`, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }));
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) as Record<string, unknown> & { success: boolean; message: string } };
  }

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { actorId: { in: users } } });
    await db.otp.deleteMany({ where: { email: { in: emails } } });
    await db.user.deleteMany({ where: { OR: [{ id: { in: users } }, { email: { in: emails } }] } });
  });

  describe("forgot password APIs", () => {
    const OLD = "Old-password-123";
    const NEW = "New-password-456";

    it("generate → verify → reset: bcrypt-hashed code, single-use authorization, new password works, old does not", async () => {
      const u = await user("CUSTOMER", OLD);
      await db.session.create({ data: { tokenHash: hashToken(`s-${tag}`), userId: u.id, kind: "CUSTOMER", expiresAt: new Date(Date.now() + 3_600_000) } });

      const g = await call(generate, { email: u.email });
      expect(g.status).toBe(200);
      expect(g.json).toMatchObject({ success: true, maskedEmail: maskEmail(u.email), expiresInMinutes: 10, resendAfterSeconds: 60 });
      const otpId = String(g.json.otpId);
      const mail = lastMail(u.email);
      expect(mail.subject).toBe("PakBestCon Password Reset OTP");
      expect(mail.subject).not.toContain(mail.code);
      expect(mail.html).toContain("PakBestCon Password Reset");
      expect(mail.html).toContain("10 minutes");
      expect(mail.html).toMatch(/Do not share this code/);
      expect(mail.sensitive).toBe(true);
      // Never in the response; only a bcrypt hash in the database.
      expect(g.text).not.toContain(mail.code);
      const row = await db.otp.findUniqueOrThrow({ where: { id: otpId } });
      expect(row.otpHash).toMatch(/^\$2[aby]\$10\$/);
      expect(row.otpHash).not.toContain(mail.code);
      expect(g.text).not.toContain(row.otpHash);
      expect(Math.abs(row.expiresAt.getTime() - row.createdAt.getTime() - 10 * 60_000)).toBeLessThan(2000);

      // No reset before verification (even with a made-up token).
      const early = await call(reset, { email: u.email, otpId, resetToken: "x".repeat(43), newPassword: NEW, confirmPassword: NEW });
      expect(early.status).toBe(401);
      expect(early.json.message).toMatch(/no longer valid/);

      const bad = await call(verify, { otpId, otp: wrongFor(mail.code) });
      expect(bad.status).toBe(400);
      expect(bad.json.message).toBe(`Incorrect code. ${OTP_POLICY.maxAttempts - 1} attempts left.`);

      const ok = await call(verify, { otpId, otp: mail.code });
      expect(ok.status).toBe(200);
      expect(ok.json).toMatchObject({ success: true, message: "OTP verified successfully", expiresInMinutes: 10 });
      const resetToken = String(ok.json.resetToken);
      expect(resetToken.length).toBeGreaterThan(30);
      const verified = await db.otp.findUniqueOrThrow({ where: { id: otpId } });
      expect(verified.verifiedAt).toBeInstanceOf(Date);
      expect(verified.resetTokenHash).toBe(hashToken(resetToken)); // only the hash is stored

      const again = await call(verify, { otpId, otp: mail.code });
      expect(again.json.message).toMatch(/already been used/);

      // Password policy and confirmation are enforced by the API.
      expect((await call(reset, { email: u.email, otpId, resetToken, newPassword: "short", confirmPassword: "short" })).status).toBe(400);
      const mismatch = await call(reset, { email: u.email, otpId, resetToken, newPassword: NEW, confirmPassword: `${NEW}x` });
      expect(mismatch.json.fieldErrors).toMatchObject({ confirmPassword: ["Passwords do not match"] });
      // Another e-mail cannot use this authorization.
      const other = await user("CUSTOMER", OLD);
      expect((await call(reset, { email: other.email, otpId, resetToken, newPassword: NEW, confirmPassword: NEW })).status).toBe(401);
      expect(await verifyPassword((await db.user.findUniqueOrThrow({ where: { id: other.id } })).passwordHash, OLD)).toBe(true);
      // A wrong token is refused.
      expect((await call(reset, { email: u.email, otpId, resetToken: `${resetToken}x`, newPassword: NEW, confirmPassword: NEW })).status).toBe(401);

      const done = await call(reset, { email: u.email, otpId, resetToken, newPassword: NEW, confirmPassword: NEW });
      expect(done.status).toBe(200);
      expect(done.json).toEqual({ success: true, message: "Password reset successfully" });
      const after = await db.user.findUniqueOrThrow({ where: { id: u.id } });
      expect(await verifyPassword(after.passwordHash, NEW)).toBe(true);
      expect(await verifyPassword(after.passwordHash, OLD)).toBe(false);
      expect(after.emailVerifiedAt).toBeInstanceOf(Date);
      expect(await db.session.count({ where: { userId: u.id } })).toBe(0); // signed out everywhere
      expect((await db.otp.findUniqueOrThrow({ where: { id: otpId } })).consumedAt).toBeInstanceOf(Date);

      // The authorization works once.
      const reuse = await call(reset, { email: u.email, otpId, resetToken, newPassword: "Third-pass-789", confirmPassword: "Third-pass-789" });
      expect(reuse.status).toBe(401);
    });

    it("unknown addresses: same response shape, no e-mail, same error messages", async () => {
      const known = await user("CUSTOMER", OLD);
      const unknown = address();
      const real = await call(generate, { email: known.email });
      const fake = await call(generate, { email: unknown });
      expect(fake.status).toBe(real.status);
      expect(Object.keys(fake.json).sort()).toEqual(Object.keys(real.json).sort());
      expect(fake.json.message).toBe(real.json.message);
      expect(mails(unknown)).toHaveLength(0);

      const realErr = await call(verify, { otpId: real.json.otpId, otp: wrongFor(lastMail(known.email).code) });
      const fakeErr = await call(verify, { otpId: fake.json.otpId, otp: "123456" });
      expect(fakeErr.json.message).toBe(realErr.json.message);
      expect(fakeErr.status).toBe(realErr.status);
      // Same cooldown on both.
      expect((await call(generate, { email: unknown })).json.message).toMatch(/Please wait \d+ seconds/);
      expect((await call(generate, { email: known.email })).json.message).toMatch(/Please wait \d+ seconds/);
    });

    it("expired, superseded, locked and invalid codes are refused", async () => {
      const u = await user("CUSTOMER", OLD);
      const first = String((await call(generate, { email: u.email })).json.otpId);
      const firstCode = lastMail(u.email).code;
      await skipCooldown(u.email);
      const second = String((await call(generate, { email: u.email })).json.otpId);
      const secondCode = lastMail(u.email).code;
      expect((await call(verify, { otpId: first, otp: firstCode })).json.message).toMatch(/no longer valid/);

      await db.otp.update({ where: { id: second }, data: { expiresAt: new Date(Date.now() - 1000) } });
      expect((await call(verify, { otpId: second, otp: secondCode })).json.message).toMatch(/expired/);

      await skipCooldown(u.email);
      const third = String((await call(generate, { email: u.email })).json.otpId);
      const thirdCode = lastMail(u.email).code;
      for (let i = 1; i < OTP_POLICY.maxAttempts; i++) expect((await call(verify, { otpId: third, otp: wrongFor(thirdCode) })).status).toBe(400);
      const locked = await call(verify, { otpId: third, otp: wrongFor(thirdCode) });
      expect(locked.status).toBe(429);
      expect(locked.json.message).toMatch(/Too many incorrect codes/);
      expect((await call(verify, { otpId: third, otp: thirdCode })).json.message).toMatch(/no longer valid/);

      expect((await call(verify, { otpId: randomUUID(), otp: "123456" })).json.message).toMatch(/code ID is not valid/);
      expect((await call(verify, { otpId: "not-a-uuid", otp: "123456" })).status).toBe(400);
      expect((await call(verify, { otpId: third, otp: "12a456" })).json.message).toBe("Enter all 6 digits of the code.");
    });

    it("rate limits: resend cooldown and at most 5 codes per address in 10 minutes", async () => {
      const u = await user("CUSTOMER", OLD);
      await call(generate, { email: u.email });
      const cool = await call(generate, { email: u.email });
      expect(cool.status).toBe(429);
      expect(cool.json.message).toMatch(/Please wait \d+ seconds/);
      for (let i = 1; i < OTP_POLICY.maxPerWindow; i++) {
        await skipCooldown(u.email);
        expect((await call(generate, { email: u.email })).status).toBe(200);
      }
      await skipCooldown(u.email);
      const capped = await call(generate, { email: u.email });
      expect(capped.status).toBe(429);
      expect(capped.json.message).toMatch(/Too many codes/);
      expect(await db.otp.count({ where: { email: u.email, verifiedAt: null, invalidatedAt: null } })).toBe(1);
    });

    it("refuses cross-site requests, bad JSON and invalid e-mail", async () => {
      expect((await call(generate, { email: "a@example.com" }, { origin: "https://evil.example" })).status).toBe(403);
      expect((await call(generate, { email: "a@example.com" }, { origin: null })).status).toBe(403);
      expect((await call(generate, "{not json")).status).toBe(400);
      const invalid = await call(generate, { email: "not-an-email" });
      expect(invalid.status).toBe(400);
      expect(invalid.json.fieldErrors).toHaveProperty("email");
    });

    it("cleanup deletes records after 10 minutes, keeping only a live unused reset authorization", async () => {
      const u = await user("CUSTOMER", OLD);
      const old = new Date(Date.now() - 11 * 60_000);
      const base = { email: u.email, userId: u.id, purpose: "PASSWORD_RESET" as const, otpHash: "x", expiresAt: new Date(old.getTime() + 600_000), createdAt: old };
      const unused = await db.otp.create({ data: base });
      const consumed = await db.otp.create({ data: { ...base, verifiedAt: old, resetTokenHash: hashToken(`a${tag}`), resetExpiresAt: new Date(Date.now() + 60_000), consumedAt: new Date() } });
      const expiredAuth = await db.otp.create({ data: { ...base, verifiedAt: old, resetTokenHash: hashToken(`b${tag}`), resetExpiresAt: new Date(Date.now() - 1000) } });
      const liveAuth = await db.otp.create({ data: { ...base, verifiedAt: old, resetTokenHash: hashToken(`c${tag}`), resetExpiresAt: new Date(Date.now() + 60_000) } });
      const fresh = await db.otp.create({ data: { ...base, createdAt: new Date() } });
      await purgeStaleOtps();
      const left = (await db.otp.findMany({ where: { id: { in: [unused.id, consumed.id, expiredAuth.id, liveAuth.id, fresh.id] } }, select: { id: true } })).map((r) => r.id);
      expect(left.sort()).toEqual([liveAuth.id, fresh.id].sort());
    });

    it("a real SMTP failure (server unreachable) is reported, not hidden, and the code is cancelled", async () => {
      const u = await user("CUSTOMER", OLD);
      Object.assign(process.env, { EMAIL_PROVIDER: "smtp", EMAIL_USER: "syedbasitabbas7@gmail.com", EMAIL_PASS: "x", SMTP_HOST: "127.0.0.1", SMTP_PORT: "1" });
      vi.resetModules();
      const freshGenerate = (await import("@/app/api/auth/generate-otp/route")).POST;
      const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
      try {
        const res = await call(freshGenerate, { email: u.email });
        expect(res.status).toBe(503);
        expect(res.json).toMatchObject({ success: false, message: "We could not send the e-mail right now. Please try again in a few minutes." });
        const res2 = await call(freshGenerate, { email: address() }); // unknown address: same failure
        expect(res2.status).toBe(503);
        expect(res2.json.message).toBe(res.json.message);
        expect(errors.mock.calls.flat().join(" ")).toMatch(/\[email:smtp\] (delivery|connection check) failed \((ECONNECTION|ESOCKET|ECONNREFUSED)\)/);
      } finally {
        errors.mockRestore();
        for (const k of ["EMAIL_USER", "EMAIL_PASS", "SMTP_HOST", "SMTP_PORT"]) delete process.env[k];
        process.env.EMAIL_PROVIDER = "outbox";
        vi.resetModules();
      }
      expect(await db.otp.count({ where: { email: u.email, invalidatedAt: null } })).toBe(0);
    });
  });

  describe("registration e-mail verification", () => {
    it("registration creates an unverified account; a duplicate registration is refused", async () => {
      const email = address();
      const created = await registerCustomer({ name: "Reg Tester", email, password: "Customer-pass-123" } as never, ip());
      users.push(created.id);
      const row = await db.user.findUniqueOrThrow({ where: { id: created.id }, include: { profile: true } });
      expect(row.emailVerifiedAt).toBeNull();
      expect(row.profile?.phoneVerifiedAt).toBeNull();
      expect(ev.needsEmailVerification(row)).toBe(true);
      await expect(registerCustomer({ name: "Again", email, password: "Customer-pass-123" } as never, ip())).rejects.toThrow(/registered but not verified/);
      await db.user.update({ where: { id: created.id }, data: { emailVerifiedAt: new Date() } });
      await expect(registerCustomer({ name: "Again", email, password: "Customer-pass-123" } as never, ip())).rejects.toThrow(/already exists/);
      expect(await db.user.count({ where: { email } })).toBe(1);
    });

    it("e-mails a 5-minute code (bcrypt), verifies it once, and marks the address verified", async () => {
      const u = await user();
      const otpId = await ev.startEmailVerification({ userId: u.id, area: "CUSTOMER", redirectTo: "/account", ip: ip() });
      const mail = lastMail(u.email);
      expect(mail.subject).toBe("PakBestCon Email Verification OTP");
      expect(mail.html).toContain("5 minutes");
      const row = await db.otp.findUniqueOrThrow({ where: { id: otpId } });
      expect(row.otpHash).toMatch(/^\$2[aby]\$/);
      expect((await ev.getEmailVerificationChallenge(otpId, "CUSTOMER"))?.maskedEmail).toBe(maskEmail(u.email));
      await expect(ev.confirmEmailVerification(otpId, "CUSTOMER", wrongFor(mail.code), ip())).rejects.toThrow(/Incorrect code. 4 attempts left./);
      expect(await ev.confirmEmailVerification(otpId, "CUSTOMER", mail.code, ip())).toEqual({ userId: u.id, redirectTo: "/account" });
      expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).emailVerifiedAt).toBeInstanceOf(Date);
      await expect(ev.confirmEmailVerification(otpId, "CUSTOMER", mail.code, ip())).rejects.toThrow(/already been used/);
      // Exactly one welcome e-mail, sent after the code e-mail, with the idempotency key of this account.
      const files = mails(u.email);
      const welcome = files.map((f) => JSON.parse(readFileSync(path.join(OUTBOX, f), "utf8")) as { subject: string; idempotencyKey?: string }).filter((m) => m.subject === "Welcome to PakBestCon");
      expect(welcome).toHaveLength(1);
      expect(welcome[0]!.idempotencyKey).toBe(`welcome/${u.id}`);
      // Verifying again later (e.g. a new sign-in code) never sends a second welcome.
      await skipCooldown(u.email);
      const again = await ev.startEmailVerification({ userId: u.id, area: "CUSTOMER", redirectTo: "/account", ip: ip() });
      await ev.confirmEmailVerification(again, "CUSTOMER", lastMail(u.email).code, ip());
      expect(mails(u.email).map((f) => JSON.parse(readFileSync(path.join(OUTBOX, f), "utf8")) as { subject: string }).filter((m) => m.subject === "Welcome to PakBestCon")).toHaveLength(1);
    });

    it("binds a code to its area; admin verification needs a staff account", async () => {
      const customer = await user();
      const otpId = await ev.startEmailVerification({ userId: customer.id, area: "CUSTOMER", redirectTo: "/account", ip: ip() });
      await expect(ev.confirmEmailVerification(otpId, "ADMIN", lastMail(customer.email).code, ip())).rejects.toThrow(/verification has ended/);
      const other = await user();
      const adminAttempt = await ev.startEmailVerification({ userId: other.id, area: "ADMIN", redirectTo: "/admin", ip: ip() });
      await expect(ev.confirmEmailVerification(adminAttempt, "ADMIN", lastMail(other.email).code, ip())).rejects.toThrow(/do not have access/);
      const staff = await user("STAFF");
      const staffOtp = await ev.startEmailVerification({ userId: staff.id, area: "ADMIN", redirectTo: "/admin", ip: ip() });
      await expect(ev.confirmEmailVerification(staffOtp, "ADMIN", lastMail(staff.email).code, ip())).resolves.toMatchObject({ userId: staff.id });
    });

    it("codes cannot cross purposes", async () => {
      const u = await user("CUSTOMER", "Old-password-123");
      const regOtp = await ev.startEmailVerification({ userId: u.id, area: "CUSTOMER", redirectTo: "/account", ip: ip() });
      const regCode = lastMail(u.email).code;
      expect((await call(verify, { otpId: regOtp, otp: regCode })).json.message).toMatch(/reset request has ended/);

      const resetOtp = String((await call(generate, { email: u.email })).json.otpId);
      const resetCode = lastMail(u.email).code;
      await expect(ev.confirmEmailVerification(resetOtp, "CUSTOMER", resetCode, ip())).rejects.toThrow(/verification has ended/);
      // Both still work for their own purpose.
      await expect(ev.confirmEmailVerification(regOtp, "CUSTOMER", regCode, ip())).resolves.toMatchObject({ userId: u.id });
      expect((await call(verify, { otpId: resetOtp, otp: resetCode })).status).toBe(200);
    });

    it("refuses disabled accounts and missing records", async () => {
      const u = await user();
      await db.user.update({ where: { id: u.id }, data: { status: "DISABLED" } });
      await expect(ev.startEmailVerification({ userId: u.id, area: "CUSTOMER", redirectTo: "/account", ip: ip() })).rejects.toThrow(/cannot be verified/);
      await expect(ev.confirmEmailVerification(randomUUID(), "CUSTOMER", "123456", ip())).rejects.toThrow(/verification has ended/);
      await expect(ev.confirmEmailVerification(undefined, "CUSTOMER", "123456", ip())).rejects.toThrow(/verification has ended/);
    });
  });

  it("sends from EMAIL_USER through the shared Nodemailer transporter", async () => {
    process.env.EMAIL_PROVIDER = "smtp";
    process.env.EMAIL_USER = "syedbasitabbas7@gmail.com";
    process.env.EMAIL_PASS = "not-a-real-password";
    vi.resetModules();
    const { transport } = await import("@/config/transport");
    const { emailProvider } = await import("@/lib/email");
    const sent: Array<{ from: unknown; to: unknown }> = [];
    const spy = vi.spyOn(transport, "sendMail").mockImplementation((async (m: { from: unknown; to: unknown }) => {
      sent.push({ from: m.from, to: m.to });
      return {};
    }) as never);
    try {
      expect((await emailProvider().send({ to: "someone@example.com", subject: "s", text: "t", sensitive: true })).delivered).toBe(true);
    } finally {
      spy.mockRestore();
      process.env.EMAIL_PROVIDER = "outbox";
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASS;
    }
    expect(sent).toEqual([{ from: { name: "PakBestCon", address: "syedbasitabbas7@gmail.com" }, to: "someone@example.com" }]);
    expect(transport.options).toMatchObject({ host: "smtp.gmail.com", port: 465, secure: true });
  });

  it("never prints a code: the console provider refuses one-time-code mail instead of logging it", async () => {
    process.env.EMAIL_PROVIDER = "console";
    vi.resetModules();
    const { emailProvider } = await import("@/lib/email");
    const logs: string[] = [];
    const spy = vi.spyOn(console, "info").mockImplementation((...a: unknown[]) => void logs.push(a.join(" ")));
    try {
      const res = await emailProvider().send({ to: "x@example.com", subject: "123456 is your code", text: "code is: 123456", sensitive: true });
      expect(res.delivered).toBe(false);
    } finally {
      spy.mockRestore();
      process.env.EMAIL_PROVIDER = "outbox";
    }
    expect(logs.join("\n")).not.toContain("123456");
    expect(logs.join("\n")).toMatch(/not delivered/);
  });
});
