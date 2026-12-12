import "server-only";
import { SITE } from "@/config/site";
import { emailButton, emailLayout, emailStyles as S, escapeHtml } from "./layout";

/** Sent once, when a new customer verifies their e-mail address. */
export function welcomeEmail({ name, shopUrl, accountUrl }: { name: string; shopUrl: string; accountUrl: string }) {
  const subject = `Welcome to ${SITE.name}`;
  const text = [
    `Dear ${name},`,
    "",
    `Your ${SITE.name} account is ready. You can now order online, follow your orders, save a wishlist and addresses, and request quotations faster.`,
    "",
    `Browse the catalogue: ${shopUrl}`,
    `Your account: ${accountUrl}`,
    "",
    SITE.name,
  ].join("\n");
  const html = emailLayout({
    title: subject,
    preheader: "Your account is ready — order online, follow orders and request quotations.",
    content: `<h1 style="${S.h1}">Welcome, ${escapeHtml(name)}</h1>
<p style="${S.p}">Your ${SITE.name} account is ready. You can now order online, follow your orders, save a wishlist and addresses, and request quotations faster — across every company in the group.</p>
${emailButton(shopUrl, "Browse the catalogue")}
<p style="${S.small}">Manage your details any time from <a href="${escapeHtml(accountUrl)}" style="color:#1D63D8;">your account</a>.</p>`,
  });
  return { subject, text, html };
}
