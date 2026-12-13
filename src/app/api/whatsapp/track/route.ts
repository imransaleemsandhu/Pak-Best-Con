import { NextResponse } from "next/server";
import { z } from "zod";
import { getCustomerSession } from "@/lib/auth/session";
import { clientIp, isSameOrigin, jsonError } from "@/lib/http";
import { LIMITS, rateLimitLocal } from "@/lib/rate-limit";
import { recordWhatsAppEnquiry } from "@/services/enquiries";

const bodySchema = z.object({
  type: z.enum(["GENERAL", "PRODUCT", "QUOTE", "ORDER"]),
  message: z.string().min(1).max(3000),
  productId: z.string().max(40).optional(),
  orderNumber: z.string().max(40).optional(),
});

/** Records that a visitor opened a WhatsApp chat (sendBeacon). Best-effort; never claims a message was sent. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Forbidden");
  if (!rateLimitLocal(`wa:${clientIp(request)}`, LIMITS.whatsappTrack.limit, LIMITS.whatsappTrack.windowMs).allowed) return new NextResponse(null, { status: 204 });
  const text = await request.text();
  if (text.length > 8000) return jsonError(413, "Too large");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return jsonError(400, "Invalid body");
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return jsonError(400, "Invalid body");
  const user = await getCustomerSession();
  await recordWhatsAppEnquiry({ ...parsed.data, userId: user?.id ?? null });
  return new NextResponse(null, { status: 204 });
}
