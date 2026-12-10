/** Role labels shared by server pages and client controls (plain module: importable from both). */
export type RoleName = "CUSTOMER" | "STAFF" | "ADMIN";

export const ROLE_LABEL: Record<RoleName, string> = { CUSTOMER: "Customer", STAFF: "Staff", ADMIN: "Administrator" };

export const ROLE_HELP: Record<RoleName, string> = {
  CUSTOMER: "Shop account only — no access to the admin area.",
  STAFF: "Admin area: orders, enquiries, products, inventory and media. No settings or user management.",
  ADMIN: "Full admin access, including settings and user management.",
};
