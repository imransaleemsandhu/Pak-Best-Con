import { z } from "zod";
import { IDEA_KIND_VALUES } from "@/config/product-idea";
import { isCountryCode } from "@/lib/customs/countries";
import { emailSchema, nameSchema, optionalIntlPhoneSchema, optionalText } from "./common";

/** "Submit your product idea / sample" — the text fields; files are checked separately on the server. */
export const productIdeaSchema = z
  .object({
    kind: z.enum(IDEA_KIND_VALUES, "Please choose what you are sending"),
    title: z.string().trim().min(3, "Please give the product a short name").max(120),
    description: z.string().trim().min(20, "Please describe the product (at least 20 characters)").max(4000),
    country: z.string().refine(isCountryCode, "Please choose your country"),
    quantity: optionalText(120),
    targetPrice: optionalText(120),
    ndaRequested: z.boolean().default(false),
    physicalSample: z.boolean().default(false),
    name: nameSchema,
    company: optionalText(120),
    email: emailSchema.optional().or(z.literal("").transform(() => undefined)),
    phone: optionalIntlPhoneSchema,
    // Honeypot: real users never fill this hidden field.
    website: z.string().max(0, "Invalid submission").optional(),
  })
  .refine((v) => v.email || v.phone, { path: ["email"], message: "Please give an e-mail address or a phone number" })
  .refine((v) => !v.ndaRequested || v.email, { path: ["email"], message: "We send the NDA by e-mail — please give your e-mail address" });

export type ProductIdeaInput = z.input<typeof productIdeaSchema>;
export type ProductIdeaData = z.output<typeof productIdeaSchema>;

/** Shape stored in Enquiry.details for PRODUCT_IDEA enquiries; read back defensively because the column is JSON. */
export const productIdeaDetailsSchema = z.object({
  idea: z.literal(true),
  kind: z.string(),
  country: z.string(),
  quantity: z.string().optional(),
  targetPrice: z.string().optional(),
  ndaRequested: z.boolean(),
  physicalSample: z.boolean(),
});

export type ProductIdeaDetails = z.infer<typeof productIdeaDetailsSchema>;
