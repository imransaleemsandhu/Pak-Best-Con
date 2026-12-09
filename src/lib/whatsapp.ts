/**
 * WhatsApp click-to-chat (https://wa.me/<number>?text=<message>).
 * Pure functions — safe for client and server. The number is supplied by site settings / env and is
 * never invented: when it is missing, callers must render a non-WhatsApp alternative.
 * Opening a chat does NOT place or confirm an order.
 */

export const WHATSAPP_DISCLAIMER =
  "WhatsApp opens a chat with our team. It does not place or confirm an order — our team will reply to confirm availability and price.";

export function normaliseWhatsAppNumber(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Pakistani local mobile format 03XXXXXXXXX → 923XXXXXXXXX
  if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export interface ProductMessageInput {
  productName: string;
  sku: string;
  url: string;
  quantity: number;
  variantLabel?: string | null;
  priceLabel?: string | null;
}

export function productEnquiryMessage(p: ProductMessageInput): string {
  const lines = [
    "Hello PakBestCon, I am interested in:",
    "",
    `Product: ${p.productName}`,
    `SKU: ${p.sku}`,
    `Quantity: ${p.quantity}`,
  ];
  if (p.variantLabel && p.variantLabel !== "Standard") lines.push(`Variant: ${p.variantLabel}`);
  if (p.priceLabel) lines.push(`Listed price: ${p.priceLabel}`);
  lines.push(`Product Link: ${p.url}`, "", "Please share further details and availability.");
  return lines.join("\n");
}

export interface CartMessageLine {
  productName: string;
  sku: string;
  variantLabel?: string | null;
  quantity: number;
  priceLabel?: string | null;
}

export function cartEnquiryMessage(lines: CartMessageLine[], siteUrl: string, totalLabel?: string): string {
  const body = lines.map((l, i) => {
    const variant = l.variantLabel && l.variantLabel !== "Standard" ? ` (${l.variantLabel})` : "";
    const price = l.priceLabel ? ` — ${l.priceLabel}` : "";
    return `${i + 1}. ${l.productName}${variant} × ${l.quantity}\n   SKU: ${l.sku}${price}`;
  });
  return [
    "Hello PakBestCon, I would like to enquire about these items:",
    "",
    ...body,
    "",
    ...(totalLabel ? [`Estimated subtotal: ${totalLabel}`, ""] : []),
    `Website: ${siteUrl}`,
    "",
    "Please confirm availability, delivery and final price.",
  ].join("\n");
}

export function orderEnquiryMessage(orderNumber: string, topic: "status" | "delivery" | "confirmation", url: string): string {
  const intro = {
    status: "I would like an update on my order.",
    delivery: "I have a question about delivery of my order.",
    confirmation: "I am following up on the confirmation of my order.",
  }[topic];
  return `Hello PakBestCon, ${intro}\n\nOrder number: ${orderNumber}\nOrder link: ${url}`;
}
