import { z } from "zod";
import { addressSchema, emailSchema, nameSchema, optionalPhoneSchema, optionalText, phoneSchema, quantitySchema } from "./common";

export const cartLineSchema = z.object({
  variantId: z.string().min(1).max(40),
  quantity: quantitySchema,
});

export const PAYMENT_METHODS = ["COD", "BANK_TRANSFER", "QUOTE"] as const;
export const DELIVERY_METHODS = ["STANDARD", "FREIGHT_QUOTE"] as const;

export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid(),
  customerName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  whatsapp: optionalPhoneSchema,
  address: addressSchema.omit({ fullName: true, phone: true }),
  notes: optionalText(1000),
  deliveryMethod: z.enum(DELIVERY_METHODS),
  paymentMethod: z.enum(PAYMENT_METHODS, "Please choose a payment option"),
  saveAddress: z.boolean().default(false),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;

export const ENQUIRY_TYPES = ["GENERAL", "PRODUCT", "QUOTE", "DIVISION", "ORDER"] as const;

export const enquirySchema = z
  .object({
    type: z.enum(ENQUIRY_TYPES),
    name: nameSchema,
    email: emailSchema.optional().or(z.literal("").transform(() => undefined)),
    phone: optionalPhoneSchema,
    company: optionalText(120),
    subject: optionalText(160),
    message: z.string().trim().min(10, "Please write at least a short message (10 characters)").max(3000),
    quantity: z.coerce.number().int().min(1).max(1_000_000).optional(),
    productId: z.string().max(40).optional(),
    divisionId: z.string().max(40).optional(),
    // Honeypot: real users never fill this hidden field.
    website: z.string().max(0, "Invalid submission").optional(),
  })
  .refine((v) => v.email || v.phone, { path: ["email"], message: "Please give an e-mail address or a phone number" });

export type EnquiryInput = z.input<typeof enquirySchema>;
export type EnquiryData = z.output<typeof enquirySchema>;
