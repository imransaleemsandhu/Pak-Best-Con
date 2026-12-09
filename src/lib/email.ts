import "server-only";
import { env } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<{ delivered: boolean }>;
}

/** Development provider: prints the message to the server console. Nothing is delivered. */
const consoleProvider: EmailProvider = {
  async send(message) {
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
      body: JSON.stringify({ from: EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text }),
    });
    if (!res.ok) {
      console.error("[email:resend] failed", res.status, await res.text().catch(() => ""));
      return { delivered: false };
    }
    return { delivered: true };
  },
};

export function emailProvider(): EmailProvider {
  return env().EMAIL_PROVIDER === "resend" ? resendProvider : consoleProvider;
}

export function isEmailDeliveryConfigured(): boolean {
  return env().EMAIL_PROVIDER === "resend";
}
