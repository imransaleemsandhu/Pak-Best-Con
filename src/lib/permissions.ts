import type { Role } from "@/generated/prisma/enums";

export const PERMISSIONS = [
  "dashboard:read",
  "products:read",
  "products:write",
  "categories:write",
  "brands:write",
  "inventory:write",
  /** Create and edit size charts. Editing an approved chart returns it to draft. */
  "sizecharts:write",
  /** Approve a size chart for storefront conversions. ADMIN only. */
  "sizecharts:approve",
  /** Edit HS classification, origin and destination tariff codes. */
  "customs:write",
  /** Verify a classification (or mark it not applicable). ADMIN only — separation of duties. */
  "customs:approve",
  "orders:read",
  "orders:write",
  "customers:read",
  "customers:write",
  /** All accounts incl. staff, role changes. ADMIN only — never granted to STAFF. */
  "users:read",
  "users:write",
  "enquiries:read",
  "enquiries:write",
  "media:write",
  "content:write",
  "settings:write",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Role → permission map. ADMIN has everything. STAFF is a safe operational subset that can be extended later
 * without touching call sites. CUSTOMER has no back-office permissions.
 */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  STAFF: [
    "dashboard:read",
    "products:read",
    "products:write",
    "inventory:write",
    "sizecharts:write",
    "customs:write",
    "orders:read",
    "orders:write",
    "customers:read",
    "enquiries:read",
    "enquiries:write",
    "media:write",
  ],
  CUSTOMER: [],
};

export function isStaffRole(role: Role): boolean {
  return role === "ADMIN" || role === "STAFF";
}

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
