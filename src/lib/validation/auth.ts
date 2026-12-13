import { z } from "zod";
import { emailSchema, nameSchema, optionalPhoneSchema, passwordSchema } from "./common";

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Please enter your password").max(128),
});

/** Admin username accepted on /admin/login; maps to the first authorised admin e-mail (owner decision 2026-12-09). */
export const ADMIN_USERNAME = "admin";

/** Admin sign-in: an e-mail address, or the development username. */
export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((v) => v === ADMIN_USERNAME || z.email().safeParse(v).success, "Please enter your e-mail address or username"),
  password: z.string().min(1, "Please enter your password").max(128),
});

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: optionalPhoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const forgotPasswordSchema = z.object({ email: emailSchema });

// ── Forgot password APIs (/api/auth/generate-otp, /verify-otp, /reset-password) ──

const otpDigits = z
  .string()
  .transform((v) => v.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter all 6 digits of the code."));
const otpIdSchema = z.uuid("This code ID is not valid. Please request a new code.");

/** Forgot password: the Turnstile token travels in the JSON body and is verified by the route. */
export const generateOtpSchema = z.object({ email: emailSchema, turnstileToken: z.string().max(2048).nullish() });

export const verifyOtpSchema = z.object({ otpId: otpIdSchema, otp: otpDigits });

export const resetPasswordSchema = z
  .object({
    email: emailSchema,
    otpId: otpIdSchema,
    resetToken: z.string().min(20, "This password reset is no longer valid. Please request a new code.").max(200),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

/** The password step of the reset dialog (client side; the server re-validates everything above). */
export const newPasswordSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string().min(1, "Please confirm your new password") })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

/**
 * Admin password change: no minimum length or complexity (owner decision 2026-12-11 — the owner wants to choose any
 * password, e.g. "admin"). Customer passwords keep `passwordSchema`.
 */
export const adminChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: z.string().min(1, "Enter a new password").max(128, "Use 128 characters or fewer"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const profileSchema = z.object({
  name: nameSchema,
  phone: optionalPhoneSchema,
  whatsapp: optionalPhoneSchema,
  marketingOptIn: z.boolean().default(false),
});

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
export type NewPasswordInput = z.input<typeof newPasswordSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type ProfileInput = z.input<typeof profileSchema>;

/** E-mail one-time code: exactly 6 digits (spaces are ignored so pasted "123 456" works). */
export const otpCodeSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code from the e-mail.")),
});
export type OtpCodeInput = z.input<typeof otpCodeSchema>;
