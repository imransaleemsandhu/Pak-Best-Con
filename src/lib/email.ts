import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { transport } from "@/config/transport";
import { emailProviderName, env } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /**
   * The message contains a secret (one-time code). Providers that log (console) print only the recipient;
   * error logs never include subjects or bodies.
   */
  sensitive?: boolean;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<{ delivered: boolean }>;
  /** Can this provider deliver right now (connects and authenticates, sends nothing)? */
  check?(): Promise<boolean>;
}

/** Development provider: prints the message to the server console. Nothing is delivered. */
const consoleProvider: EmailProvider = {
  async send(message) {
    if (message.sensitive) {
      // Subject and body contain a one-time code: never print them. The message is NOT delivered.
      console.info(`[email:console] not delivered: a one-time-code e-mail to ${message.to} needs a real provider (set EMAIL_USER and EMAIL_PASS).`);
      return { delivered: false };
    }
    console.info(`\n[email:console] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`);
    return { delivered: false };
  },
};

/** Resend HTTP API (https://resend.com). Prepared — requires RESEND_API_KEY and a verified sender domain. */
const resendProvider: EmailProvider = {
  async send(message) {
    const { RESEND_API_KEY, EMAIL_FROM } = env();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
    });
    if (!res.ok) {
      console.error("[email:resend] failed with status", res.status);
      return { delivered: false };
    }
    return { delivered: true };
  },
};

function smtpErrorCode(err: unknown): string {
  const e = err as { code?: string; responseCode?: number };
  return String(e.code ?? e.responseCode ?? "unknown");
}

/** SMTP via the shared Nodemailer transporter (src/config/transport.ts): Gmail with an App Password. */
const smtpProvider: EmailProvider = {
  async send(message) {
    const e = env();
    try {
      // Gmail rewrites any other From address to the authenticated account, so send as EMAIL_USER.
      await transport.sendMail({ from: { name: e.EMAIL_FROM_NAME, address: e.EMAIL_USER! }, to: message.to, subject: message.subject, text: message.text, html: message.html });
      return { delivered: true };
    } catch (err) {
      // Log the failure class only (e.g. EAUTH = wrong App Password, ESOCKET/ETIMEDOUT = connection), never content.
      console.error(`[email:smtp] delivery failed (${smtpErrorCode(err)})`);
      return { delivered: false };
    }
  },
  async check() {
    try {
      await transport.verify();
      return true;
    } catch (err) {
      console.error(`[email:smtp] connection check failed (${smtpErrorCode(err)})`);
      return false;
    }
  },
};

/** Automated tests only: each message is written to EMAIL_OUTBOX_DIR (or the OS temp dir) as JSON. */
const outboxProvider: EmailProvider = {
  async send(message) {
    const dir = outboxDir();
    await mkdir(dir, { recursive: true });
    const file = `${Date.now()}-${message.to.replace(/[^a-z0-9@._-]/gi, "_")}.json`;
    await writeFile(path.join(dir, file), JSON.stringify({ ...message, sentAt: new Date().toISOString() }));
    return { delivered: true };
  },
};

export function outboxDir(): string {
  return env().EMAIL_OUTBOX_DIR ?? path.join(os.tmpdir(), "pakbestcon-outbox");
}

export function emailProvider(): EmailProvider {
  switch (emailProviderName()) {
    case "smtp":
      return smtpProvider;
    case "resend":
      return resendProvider;
    case "outbox":
      return outboxProvider;
    default:
      return consoleProvider;
  }
}

/** True when messages actually leave the server (or reach the test outbox). */
export function isEmailDeliveryConfigured(): boolean {
  return emailProviderName() !== "console";
}
