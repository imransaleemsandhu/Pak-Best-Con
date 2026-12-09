"use server";

import { getCustomerSession, clientMeta } from "@/lib/auth/session";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { enquirySchema, type EnquiryData, type EnquiryInput } from "@/lib/validation/commerce";
import { createEnquiry } from "@/services/enquiries";

export async function submitEnquiryAction(input: EnquiryInput | EnquiryData): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const { ip } = await clientMeta();
    const limit = rateLimit(`enquiry:${ip}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowMs);
    if (!limit.allowed) throw new AppError("RATE_LIMITED", "You have sent several enquiries recently. Please try again shortly.");
    const data = parseOrThrow(enquirySchema, input);
    const user = await getCustomerSession();
    return createEnquiry(data, user?.id ?? null);
  }, "Thank you — your enquiry has been sent. Our team will contact you soon.");
}
