import "server-only";
import type { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { addressSchema } from "@/lib/validation/common";
import type { profileSchema } from "@/lib/validation/auth";

type AddressData = z.output<typeof addressSchema> & { label?: string };
type ProfileData = z.output<typeof profileSchema>;

// Every function is scoped by userId: a customer can only ever touch their own rows.

export function listAddresses(userId: string) {
  return db.address.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
}

export function getDefaultAddress(userId: string) {
  return db.address.findFirst({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
}

export async function getProfile(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, createdAt: true, profile: true } });
  if (!user) throw new AppError("NOT_FOUND", "Account not found.");
  return user;
}

export async function updateProfile(userId: string, data: ProfileData): Promise<void> {
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { name: data.name } }),
    db.customerProfile.upsert({
      where: { userId },
      create: { userId, phone: data.phone ?? null, whatsapp: data.whatsapp ?? null, marketingOptIn: data.marketingOptIn },
      update: { phone: data.phone ?? null, whatsapp: data.whatsapp ?? null, marketingOptIn: data.marketingOptIn },
    }),
  ]);
}

const MAX_ADDRESSES = 10;

export async function saveAddress(userId: string, data: AddressData, addressId?: string): Promise<void> {
  const fields = {
    label: data.label ?? null,
    fullName: data.fullName,
    phone: data.phone,
    line1: data.line1,
    line2: data.line2 ?? null,
    city: data.city,
    province: data.province,
    postalCode: data.postalCode ?? null,
  };
  if (addressId) {
    const { count } = await db.address.updateMany({ where: { id: addressId, userId }, data: fields });
    if (count !== 1) throw new AppError("NOT_FOUND", "Address not found.");
    return;
  }
  const existing = await db.address.count({ where: { userId } });
  if (existing >= MAX_ADDRESSES) throw new AppError("CONFLICT", `You can save up to ${MAX_ADDRESSES} addresses.`);
  await db.address.create({ data: { ...fields, userId, isDefault: existing === 0 } });
}

export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  const addr = await db.address.findFirst({ where: { id: addressId, userId } });
  if (!addr) throw new AppError("NOT_FOUND", "Address not found.");
  await db.address.delete({ where: { id: addr.id } });
  if (addr.isDefault) {
    const next = await db.address.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}

export async function setDefaultAddress(userId: string, addressId: string): Promise<void> {
  const addr = await db.address.findFirst({ where: { id: addressId, userId }, select: { id: true } });
  if (!addr) throw new AppError("NOT_FOUND", "Address not found.");
  await db.$transaction([
    db.address.updateMany({ where: { userId }, data: { isDefault: false } }),
    db.address.update({ where: { id: addr.id }, data: { isDefault: true } }),
  ]);
}

export async function listFavouriteProductIds(userId: string): Promise<string[]> {
  const rows = await db.favourite.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { productId: true } });
  return rows.map((r) => r.productId);
}
