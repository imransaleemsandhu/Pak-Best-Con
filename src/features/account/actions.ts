"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCustomer } from "@/lib/auth/guards";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { changePasswordSchema, profileSchema } from "@/lib/validation/auth";
import { addressSchema } from "@/lib/validation/common";
import { deleteAddress, saveAddress, setDefaultAddress, updateProfile } from "@/services/account";
import { changePassword } from "@/services/auth";

const id = z.string().min(1).max(40);
const addressInput = addressSchema.extend({ label: z.string().trim().max(40).optional() });

export async function updateProfileAction(input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireCustomer();
    await updateProfile(user.id, parseOrThrow(profileSchema, input));
    revalidatePath("/account");
    return null;
  }, "Profile saved.");
}

export async function saveAddressAction(input: unknown, addressId?: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireCustomer();
    await saveAddress(user.id, parseOrThrow(addressInput, input), addressId ? parseOrThrow(id, addressId) : undefined);
    revalidatePath("/account/addresses");
    return null;
  }, "Address saved.");
}

export async function deleteAddressAction(addressId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireCustomer();
    await deleteAddress(user.id, parseOrThrow(id, addressId));
    revalidatePath("/account/addresses");
    return null;
  }, "Address removed.");
}

export async function setDefaultAddressAction(addressId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireCustomer();
    await setDefaultAddress(user.id, parseOrThrow(id, addressId));
    revalidatePath("/account/addresses");
    return null;
  }, "Default address updated.");
}

export async function changePasswordAction(input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireCustomer();
    const data = parseOrThrow(changePasswordSchema, input);
    await changePassword(user.id, data.currentPassword, data.password, user.sessionId);
    return null;
  }, "Password changed. Other devices have been signed out.");
}
