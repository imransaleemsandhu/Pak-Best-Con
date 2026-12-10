import { existsSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

/**
 * E-mail OTP support for E2E runs. E-mail verification is mandatory, so the server under test must deliver to the
 * test outbox (EMAIL_PROVIDER=outbox with the same EMAIL_OUTBOX_DIR as the test run). Sign-in of an unverified
 * account passes through /verify-email or /admin/verify; these helpers read the code from the outbox like a user
 * reads the e-mail.
 */
export const OUTBOX = process.env.EMAIL_OUTBOX_DIR ?? path.join(os.tmpdir(), "pakbestcon-outbox");
const VERIFY_PATH = /\/(verify-email|admin\/verify)$/;

export interface OutboxMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  sentAt: string;
}

/** Which e-mail: registration/sign-in verification or forgot-password code. */
export type MailKind = "verification" | "password reset";

/** Newest e-mail of `kind` to `email`, waiting up to 10 s; `newerThan` skips mails sent before that time (ms). */
export async function latestMail(email: string, newerThan = 0, kind: MailKind = "verification"): Promise<OutboxMail & { code: string }> {
  const key = email.replace(/[^a-z0-9@._-]/gi, "_");
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (existsSync(OUTBOX)) {
      const files = readdirSync(OUTBOX).filter((f) => f.endsWith(`-${key}.json`) && Number(f.split("-")[0]) > newerThan).sort();
      for (const file of files.reverse()) {
        const mail = JSON.parse(readFileSync(path.join(OUTBOX, file), "utf8")) as OutboxMail;
        const code = new RegExp(`${kind} code is: (\\d{6})`).exec(mail.text)?.[1];
        if (code) return { ...mail, code };
      }
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No ${kind} e-mail for ${email} in ${OUTBOX}`);
}

/** After submitting sign-in/registration: complete the OTP step if it is shown, then expect `target`. */
export async function completeSignIn(page: Page, email: string, target: RegExp, submittedAt = Date.now() - 1000): Promise<void> {
  await page.waitForURL((u) => VERIFY_PATH.test(u.pathname) || target.test(u.pathname + u.search), { timeout: 30_000 });
  if (VERIFY_PATH.test(new URL(page.url()).pathname)) {
    const { code } = await latestMail(email, submittedAt);
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^Verification code/).fill(code);
    await page.getByRole("button", { name: "Verify e-mail" }).click();
  }
  await expect(page).toHaveURL(target);
}
