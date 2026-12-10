import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

const port = Number(process.env.SMTP_PORT || 465);

/**
 * The application's single Nodemailer transporter: Gmail SMTP (smtp.gmail.com:465, TLS) authenticated with
 * EMAIL_USER and a Gmail App Password in EMAIL_PASS. Credentials come only from the environment.
 * SMTP_HOST/SMTP_PORT exist so the same transporter can be pointed at a test SMTP server.
 * Every e-mail leaves through `src/lib/email.ts`, which sends with this transporter from EMAIL_USER.
 */
export const transport: Transporter<SMTPTransport.SentMessageInfo, SMTPTransport.Options> = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port,
  secure: port === 465,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});
