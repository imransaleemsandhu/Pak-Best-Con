"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { rupeesSchema, orderMetaSchema, orderStatusSchema } from "@/lib/validation/admin";
import { setCustomerStatus } from "@/services/admin/customers";
import { audit } from "@/services/audit";
import { sendOrderStatusUpdate } from "@/services/notifications";
import { recordPayment, setQuotedTotal, updateOrderMeta, updateOrderStatus } from "@/services/orders/orders";
import { ENQUIRY_STATUSES, updateEnquiry } from "@/services/enquiries";
import { changePassword } from "@/services/auth";
import { adminChangePasswordSchema } from "@/lib/validation/auth";
import { normaliseWhatsAppNumber } from "@/lib/whatsapp";
import { saveSetting, settingsSchemas, type SettingsKey } from "@/services/settings";

const id = z.string().min(1).max(40);

export async function updateOrderStatusAction(input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("orders:write");
    const d = parseOrThrow(orderStatusSchema, input);
    const { historyId } = await updateOrderStatus(d.orderId, d.status, user.id, d.note ?? undefined);
    // After the commit: a failed e-mail never undoes a status change.
    await sendOrderStatusUpdate(d.orderId, historyId);
    revalidatePath("/admin/orders");
    return null;
  }, "Order status updated.");
}

export async function updateOrderMetaAction(input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("orders:write");
    const { orderId, ...meta } = parseOrThrow(orderMetaSchema, input);
    await updateOrderMeta(orderId, user.id, meta);
    revalidatePath("/admin/orders");
    return null;
  }, "Order details saved.");
}

export async function recordPaymentAction(orderId: string, reference: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("orders:write");
    await recordPayment(parseOrThrow(id, orderId), user.id, parseOrThrow(z.string().trim().max(80), reference) || undefined);
    revalidatePath("/admin");
    return null;
  }, "Payment recorded.");
}

export async function setQuotedTotalAction(orderId: string, rupees: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("orders:write");
    const minor = parseOrThrow(rupeesSchema.refine((v) => v !== null && v > 0, "Enter the quoted total"), rupees);
    await setQuotedTotal(parseOrThrow(id, orderId), user.id, minor!);
    revalidatePath("/admin/orders");
    return null;
  }, "Quoted total saved.");
}

export async function updateEnquiryAction(enquiryId: string, input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("enquiries:write");
    const d = parseOrThrow(z.object({ status: z.enum(ENQUIRY_STATUSES as [string, ...string[]]).optional(), internalNotes: z.string().trim().max(2000).nullable().optional() }), input);
    await updateEnquiry(parseOrThrow(id, enquiryId), user.id, d as Parameters<typeof updateEnquiry>[2]);
    revalidatePath("/admin/enquiries");
    return null;
  }, "Enquiry updated.");
}

export async function setCustomerStatusAction(customerId: string, status: "ACTIVE" | "DISABLED"): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("customers:write");
    await setCustomerStatus(parseOrThrow(id, customerId), parseOrThrow(z.enum(["ACTIVE", "DISABLED"]), status), user.id);
    revalidatePath("/admin/customers");
    return null;
  }, status === "DISABLED" ? "Account disabled and signed out." : "Account enabled.");
}

/** Site settings: "content" (announcement/hero/contact) vs "settings" (commerce/whatsapp) permissions. */
export async function saveSettingAction(key: SettingsKey, value: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const k = parseOrThrow(z.enum(Object.keys(settingsSchemas) as [SettingsKey, ...SettingsKey[]]), key);
    const user = await requireStaff(k === "commerce" || k === "whatsapp" ? "settings:write" : "content:write");
    const parsed = parseOrThrow(settingsSchemas[k] as z.ZodType, value) as Record<string, unknown>;
    if (k === "whatsapp" && parsed.number && !normaliseWhatsAppNumber(String(parsed.number))) {
      throw new AppError("VALIDATION", "Enter the WhatsApp number in international format, e.g. 923001234567.", { number: ["Invalid WhatsApp number"] });
    }
    if (k === "announcement" && parsed.linkHref && !/^\/(?!\/)[\w\-/?=&.#%]*$/.test(String(parsed.linkHref))) {
      throw new AppError("VALIDATION", "Announcement links must be pages on this website (start with /).", { linkHref: ["Use a site path like /shop"] });
    }
    await saveSetting(k, parsed);
    await audit(user.id, "settings.update", "SiteSetting", k);
    revalidatePath("/", "layout");
    return null;
  }, "Settings saved.");
}

export async function changeAdminPasswordAction(input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("dashboard:read");
    const data = parseOrThrow(adminChangePasswordSchema, input);
    await changePassword(user.id, data.currentPassword, data.password, user.sessionId);
    await audit(user.id, "admin.password.change", "User", user.id);
    return null;
  }, "Password changed. Other sessions have been signed out.");
}
