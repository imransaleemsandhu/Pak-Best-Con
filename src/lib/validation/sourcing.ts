import { z } from "zod";
import { REQUIREMENT_TYPE_VALUES, SERVICE_OFFER_IDS } from "@/config/services";
import { isCountryCode } from "@/lib/customs/countries";
import { emailSchema, nameSchema, optionalIntlPhoneSchema, optionalText } from "./common";

/** "Tell us what you need": a global product or business requirement from anywhere in the world. */
export const sourcingRequestSchema = z
  .object({
    need: z.enum(REQUIREMENT_TYPE_VALUES, "Please choose what you need"),
    description: z.string().trim().min(10, "Please describe what you need (at least 10 characters)").max(3000),
    destinationCountry: z.string().refine(isCountryCode, "Please choose the destination country"),
    quantity: optionalText(120),
    budget: optionalText(120),
    service: z.enum(SERVICE_OFFER_IDS).optional().or(z.literal("").transform(() => undefined)),
    name: nameSchema,
    company: optionalText(120),
    email: emailSchema.optional().or(z.literal("").transform(() => undefined)),
    phone: optionalIntlPhoneSchema,
    // Honeypot: real users never fill this hidden field.
    website: z.string().max(0, "Invalid submission").optional(),
  })
  .refine((v) => v.email || v.phone, { path: ["email"], message: "Please give an e-mail address or a phone number" });

export type SourcingRequestInput = z.input<typeof sourcingRequestSchema>;
export type SourcingRequestData = z.output<typeof sourcingRequestSchema>;

/** Shape stored in Enquiry.details for SOURCING enquiries; read back defensively because the column is JSON. */
export const sourcingDetailsSchema = z.object({
  need: z.string(),
  destinationCountry: z.string(),
  quantity: z.string().optional(),
  budget: z.string().optional(),
  service: z.string().optional(),
});

export type SourcingDetails = z.infer<typeof sourcingDetailsSchema>;
