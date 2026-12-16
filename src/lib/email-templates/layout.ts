import "server-only";
import { LOGO, SITE } from "@/config/site";
import { absoluteUrl } from "@/lib/utils";

/** Site palette for e-mail (inline styles only — e-mail clients ignore stylesheets). */
export const EMAIL_COLORS = {
  ink: "#172033",
  inkSoft: "#3A465B",
  muted: "#5B6779",
  line: "#E5EDF5",
  mist: "#F7FAFC",
  brand: "#1D63D8",
  brandDeep: "#0B2A5B",
  brandSoft: "#EAF5FF",
  signal: "#9FD3FF",
  signalSoft: "#EAF5FF",
} as const;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const FONT = "Arial,Helvetica,sans-serif";

/**
 * Branded e-mail shell: logo, white card on ivory, footer. Table layout so it renders in Gmail, Outlook and mobile
 * clients. `content` is trusted HTML built by the templates (every dynamic value must go through escapeHtml).
 */
export function emailLayout({ title, preheader, content, maxWidth = 560 }: { title: string; preheader: string; content: string; maxWidth?: number }): string {
  const c = EMAIL_COLORS;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${c.mist};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.mist};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:${maxWidth}px;background:#ffffff;border:1px solid ${c.line};border-radius:16px;">
      <tr><td style="height:6px;background:${c.brand};border-radius:16px 16px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td align="center" style="padding:24px 28px 4px;">
        <img src="${absoluteUrl(LOGO.emailPng.src)}" width="${LOGO.emailPng.width}" height="${LOGO.emailPng.height}" alt="${SITE.name}" style="display:block;border:0;width:${LOGO.emailPng.width}px;height:auto;">
      </td></tr>
      <tr><td style="padding:12px 32px 8px;font-family:${FONT};color:${c.ink};">
${content}
      </td></tr>
      <tr><td style="padding:20px 32px 26px;font-family:${FONT};font-size:12px;line-height:18px;color:${c.muted};border-top:1px solid ${c.line};">
        ${SITE.name} · <a href="${absoluteUrl("/")}" style="color:${c.muted};">${SITE.domain}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export const emailStyles = {
  h1: `margin:0 0 12px;font-family:${FONT};font-size:22px;line-height:30px;font-weight:700;color:${EMAIL_COLORS.ink};`,
  p: `margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:23px;color:${EMAIL_COLORS.inkSoft};`,
  small: `margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:20px;color:${EMAIL_COLORS.muted};`,
  button: `display:inline-block;background:${EMAIL_COLORS.brand};color:#ffffff;font-family:${FONT};font-size:15px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:999px;`,
  callout: `margin:0 0 16px;padding:12px 14px;border-left:3px solid ${EMAIL_COLORS.signal};background:${EMAIL_COLORS.signalSoft};font-family:${FONT};font-size:14px;line-height:21px;color:${EMAIL_COLORS.ink};`,
} as const;

/** A primary call-to-action button (bulletproof enough for major clients). */
export function emailButton(href: string, label: string): string {
  return `<p style="margin:8px 0 20px;"><a href="${escapeHtml(href)}" style="${emailStyles.button}">${escapeHtml(label)}</a></p>`;
}
