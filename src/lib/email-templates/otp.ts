import "server-only";
import { LOGO, SITE } from "@/config/site";
import { absoluteUrl } from "@/lib/utils";

const COLORS = { ink: "#0A1633", inkSoft: "#3A4766", muted: "#5A6788", line: "#E3E7F0", mist: "#F4F6FB", brand: "#1F4FE0", brandSoft: "#E7EEFF" };

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export type OtpEmailKind = "verify" | "reset";

const COPY: Record<OtpEmailKind, { subject: string; label: string; heading: string; action: string; ignore: string }> = {
  verify: {
    subject: "Email Verification OTP",
    label: "verification code",
    heading: "Verify your e-mail address",
    action: "verify your e-mail address and finish signing in",
    ignore: "If you did not try to sign in or create an account, you can ignore this e-mail.",
  },
  reset: {
    subject: "Password Reset OTP",
    label: "password reset code",
    heading: "PakBestCon Password Reset",
    action: "confirm it is you and choose a new password",
    ignore: "If you did not ask to reset your password, you can ignore this e-mail; your password has not been changed.",
  },
};

/**
 * One-time-code e-mail in the PakBestCon style (official logo, site palette). Table layout and inline styles
 * so it renders in Gmail, Outlook and mobile clients; a plain-text part carries the same content.
 */
export function otpEmail({ name, code, minutes, kind }: { name: string; code: string; minutes: number; kind: OtpEmailKind }) {
  const copy = COPY[kind];
  const purposeLabel = copy.action;
  // The code is not in the subject, so it does not show in lock-screen notification previews.
  const subject = `${SITE.name} ${copy.subject}`;
  const text = [
    `Hello ${name},`,
    "",
    `Your ${SITE.name} ${copy.label} is: ${code}`,
    "",
    `Enter it on the website to ${purposeLabel}. The code expires in ${minutes} minutes and can be used once.`,
    "",
    `Do not share this code with anyone. ${SITE.name} staff will never ask you for it.`,
    copy.ignore,
    "",
    `${SITE.name} · ${SITE.domain}`,
  ].join("\n");

  const logoUrl = absoluteUrl(LOGO.png);
  const digits = escapeHtml(code)
    .split("")
    .map((d) => `<span style="display:inline-block;min-width:34px;">${d}</span>`)
    .join("");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.mist};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your ${copy.label} expires in ${minutes} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.mist};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid ${COLORS.line};border-radius:14px;">
      <tr><td align="center" style="padding:28px 28px 8px;">
        <img src="${logoUrl}" width="132" height="76" alt="${SITE.name}" style="display:block;border:0;width:132px;height:auto;">
      </td></tr>
      <tr><td style="padding:12px 32px 0;font-family:Arial,Helvetica,sans-serif;color:${COLORS.ink};">
        <h1 style="margin:0 0 12px;font-size:20px;line-height:28px;font-weight:700;">${copy.heading}</h1>
        <p style="margin:0 0 20px;font-size:15px;line-height:23px;color:${COLORS.inkSoft};">Hello ${escapeHtml(name)}, enter this code on the ${SITE.name} website to ${escapeHtml(purposeLabel)}.</p>
      </td></tr>
      <tr><td align="center" style="padding:0 32px;">
        <div style="background:${COLORS.brandSoft};border-radius:10px;padding:18px 12px;font-family:'Courier New',Courier,monospace;font-size:32px;line-height:40px;font-weight:700;color:${COLORS.brand};letter-spacing:2px;">${digits}</div>
      </td></tr>
      <tr><td style="padding:20px 32px 8px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:${COLORS.inkSoft};">
        <p style="margin:0 0 12px;">This code expires in <strong style="color:${COLORS.ink};">${minutes} minutes</strong> and can be used once. Requesting a new code cancels this one.</p>
        <p style="margin:0 0 12px;padding:12px 14px;border-left:3px solid #F2A900;background:#FFF8E6;color:${COLORS.ink};"><strong>Do not share this code</strong> with anyone. ${SITE.name} staff will never ask you for it.</p>
        <p style="margin:0;">${copy.ignore}</p>
      </td></tr>
      <tr><td style="padding:24px 32px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:${COLORS.muted};border-top:1px solid ${COLORS.line};">
        ${SITE.name} · <a href="${absoluteUrl("/")}" style="color:${COLORS.muted};">${SITE.domain}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
  return { subject, text, html };
}
