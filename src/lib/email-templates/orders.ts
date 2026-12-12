import "server-only";
import { SITE } from "@/config/site";
import { EMAIL_COLORS as C, emailButton, emailLayout, emailStyles as S, escapeHtml } from "./layout";

export interface OrderEmailLine {
  name: string;
  detail?: string;
  quantity: number;
  amount: string;
}

export interface OrderConfirmationInput {
  customerName: string;
  orderNumber: string;
  lines: OrderEmailLine[];
  totals: { label: string; value: string; strong?: boolean }[];
  meta: { label: string; value: string }[];
  link: string;
}

/** Order received: summary table, totals, payment/delivery method and a link to the order page. */
export function orderConfirmationEmail(o: OrderConfirmationInput) {
  const subject = `${SITE.name} order ${o.orderNumber} received`;
  const text = [
    `Dear ${o.customerName},`,
    "",
    `Thank you — we have received your order ${o.orderNumber}. Our team will contact you to confirm it before dispatch.`,
    "",
    ...o.lines.map((l) => `- ${l.name}${l.detail ? ` (${l.detail})` : ""} × ${l.quantity}: ${l.amount}`),
    "",
    ...o.totals.map((t) => `${t.label}: ${t.value}`),
    ...o.meta.map((m) => `${m.label}: ${m.value}`),
    "",
    `View your order: ${o.link}`,
    "",
    SITE.name,
  ].join("\n");

  const rows = o.lines
    .map(
      (l) => `<tr>
  <td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;line-height:20px;color:${C.ink};">${escapeHtml(l.name)}${l.detail ? `<br><span style="color:${C.muted};font-size:12px;">${escapeHtml(l.detail)}</span>` : ""}</td>
  <td align="center" style="padding:10px 8px;border-bottom:1px solid ${C.line};font-size:14px;color:${C.inkSoft};white-space:nowrap;">× ${l.quantity}</td>
  <td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;color:${C.ink};white-space:nowrap;">${escapeHtml(l.amount)}</td>
</tr>`,
    )
    .join("");
  const totals = o.totals
    .map(
      (t) => `<tr><td style="padding:4px 0;font-size:14px;color:${t.strong ? C.ink : C.inkSoft};${t.strong ? "font-weight:700;" : ""}">${escapeHtml(t.label)}</td>
<td align="right" style="padding:4px 0;font-size:${t.strong ? 16 : 14}px;color:${C.ink};${t.strong ? "font-weight:700;" : ""}white-space:nowrap;">${escapeHtml(t.value)}</td></tr>`,
    )
    .join("");
  const meta = o.meta.map((m) => `<strong style="color:${C.ink};">${escapeHtml(m.label)}:</strong> ${escapeHtml(m.value)}`).join("<br>");

  const html = emailLayout({
    title: subject,
    preheader: `We have received order ${o.orderNumber}. Our team will confirm it before dispatch.`,
    content: `<h1 style="${S.h1}">Thank you for your order</h1>
<p style="${S.p}">Dear ${escapeHtml(o.customerName)}, we have received order <strong style="color:${C.ink};">${escapeHtml(o.orderNumber)}</strong>. Our team will contact you to confirm it before dispatch.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;margin:0 0 12px;">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;margin:0 0 16px;">${totals}</table>
<p style="${S.small}">${meta}</p>
${emailButton(o.link, "View your order")}`,
  });
  return { subject, text, html };
}

export interface OrderStatusInput {
  customerName: string;
  orderNumber: string;
  statusLabel: string;
  message: string;
  note?: string | null;
  tracking?: string | null;
  link?: string | null;
}

/** Status change (confirmed, shipped, delivered, cancelled, refunded …). */
export function orderStatusEmail(o: OrderStatusInput) {
  const subject = `${SITE.name} order ${o.orderNumber}: ${o.statusLabel}`;
  const follow = o.link ? `Follow your order: ${o.link}` : "Follow your order with the link in your order confirmation e-mail.";
  const text = [
    `Dear ${o.customerName},`,
    "",
    o.message,
    "",
    ...(o.note ? [`Note from our team: ${o.note}`, ""] : []),
    ...(o.tracking ? [`Tracking: ${o.tracking}`, ""] : []),
    follow,
    "",
    SITE.name,
  ].join("\n");

  const html = emailLayout({
    title: subject,
    preheader: `${o.orderNumber}: ${o.statusLabel}. ${o.message}`,
    content: `<p style="margin:0 0 10px;"><span style="display:inline-block;background:${C.brandSoft};color:${C.brand};font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:6px 12px;border-radius:999px;">${escapeHtml(o.statusLabel)}</span></p>
<h1 style="${S.h1}">Order ${escapeHtml(o.orderNumber)}</h1>
<p style="${S.p}">Dear ${escapeHtml(o.customerName)}, ${escapeHtml(o.message.charAt(0).toLowerCase() + o.message.slice(1))}</p>
${o.note ? `<p style="${S.callout}"><strong>Note from our team:</strong> ${escapeHtml(o.note)}</p>` : ""}
${o.tracking ? `<p style="${S.p}"><strong style="color:${C.ink};">Tracking:</strong> ${escapeHtml(o.tracking)}</p>` : ""}
${o.link ? emailButton(o.link, "Follow your order") : `<p style="${S.small}">Follow your order with the link in your order confirmation e-mail.</p>`}`,
  });
  return { subject, text, html };
}
