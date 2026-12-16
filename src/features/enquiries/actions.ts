"use server";

import { getCustomerSession, clientMeta } from "@/lib/auth/session";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { LIMITS, rateLimitShared } from "@/lib/rate-limit";
import { enquirySchema, type EnquiryData, type EnquiryInput } from "@/lib/validation/commerce";
import { sourcingRequestSchema, type SourcingRequestData, type SourcingRequestInput } from "@/lib/validation/sourcing";
import { createEnquiry, createSourcingRequest } from "@/services/enquiries";
import { verifyTurnstile } from "@/lib/turnstile";

export async function submitEnquiryAction(input: EnquiryInput | EnquiryData, turnstileToken?: string | null): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const { ip } = await clientMeta();
    const limit = await rateLimitShared(`enquiry:${ip}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowMs);
    if (!limit.allowed) throw new AppError("RATE_LIMITED", "You have sent several enquiries recently. Please try again shortly.");
    const data = parseOrThrow(enquirySchema, input);
    await verifyTurnstile(turnstileToken, ip, "enquiry");
    const user = await getCustomerSession();
    return createEnquiry(data, user?.id ?? null);
  }, "Thank you — your enquiry has been sent. Our team will contact you soon.");
}

export async function submitSourcingRequestAction(input: SourcingRequestInput | SourcingRequestData, turnstileToken?: string | null): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const { ip } = await clientMeta();
    const limit = await rateLimitShared(`enquiry:${ip}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowMs);
    if (!limit.allowed) throw new AppError("RATE_LIMITED", "You have sent several requests recently. Please try again shortly.");
    const data = parseOrThrow(sourcingRequestSchema, input);
    await verifyTurnstile(turnstileToken, ip, "enquiry");
    const user = await getCustomerSession();
    return createSourcingRequest(data, user?.id ?? null);
  }, "Thank you — your requirement has been received. Our team will review it and contact you.");
}
