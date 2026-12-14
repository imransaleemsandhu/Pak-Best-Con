import { Boxes, Building2, FileText, FolderTree, Gauge, Image as ImageIcon, Inbox, Package, Ruler, Settings, ShoppingCart, Tags, UserCog, Users, type LucideIcon } from "lucide-react";
import type { Permission } from "@/lib/permissions";

/**
 * Admin navigation: one source for the sidebar, breadcrumbs and command search. Filtering by permission is for
 * clarity only — every page and server action keeps its own guard.
 */
export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  /** Extra words the command search matches. */
  keywords?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  { id: "overview", label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: Gauge, permission: "dashboard:read", keywords: "home revenue statistics" }] },
  {
    id: "sales",
    label: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart, permission: "orders:read", keywords: "sales payments shipping customs" },
      { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, permission: "enquiries:read", keywords: "messages quotes whatsapp" },
      { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers:read", keywords: "accounts buyers" },
    ],
  },
  {
    id: "catalogue",
    label: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package, permission: "products:read", keywords: "items variants hs code" },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, permission: "inventory:write", keywords: "stock" },
      { href: "/admin/size-charts", label: "Size charts", icon: Ruler, permission: "sizecharts:write", keywords: "sizes uk us eu" },
      { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: "categories:write" },
      { href: "/admin/brands", label: "Brands", icon: Tags, permission: "brands:write" },
      { href: "/admin/media", label: "Media", icon: ImageIcon, permission: "media:write", keywords: "images uploads" },
    ],
  },
  {
    id: "website",
    label: "Website",
    items: [
      { href: "/admin/content", label: "Content", icon: FileText, permission: "content:write", keywords: "pages announcement" },
      { href: "/admin/divisions", label: "Companies", icon: Building2, permission: "content:write", keywords: "divisions" },
      { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings:write", keywords: "delivery payment store" },
    ],
  },
  { id: "admin", label: "Administration", items: [{ href: "/admin/users", label: "Users", icon: UserCog, permission: "users:read", keywords: "staff roles permissions" }] },
];

/** Pages reachable outside the sidebar (breadcrumb labels). */
const EXTRA_LABELS: Record<string, string> = { "/admin/profile": "Profile" };

export function visibleGroups(permissions: readonly Permission[]): NavGroup[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => permissions.includes(i.permission)) })).filter((g) => g.items.length > 0);
}

export function isActive(href: string, pathname: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Breadcrumbs from the path: section from the nav, then "New" or "Details" for deeper pages (record names are in
 * the page heading; the trail never invents them).
 */
export function breadcrumbsFor(pathname: string): { href: string; label: string }[] {
  const crumbs = [{ href: "/admin", label: "Dashboard" }];
  if (pathname === "/admin") return crumbs;
  const all = NAV_GROUPS.flatMap((g) => g.items);
  const section = all.filter((i) => i.href !== "/admin" && isActive(i.href, pathname)).sort((a, b) => b.href.length - a.href.length)[0];
  const base = section?.href ?? Object.keys(EXTRA_LABELS).find((p) => pathname.startsWith(p));
  if (!base) return crumbs;
  crumbs.push({ href: base, label: section?.label ?? EXTRA_LABELS[base]! });
  const rest = pathname.slice(base.length).split("/").filter(Boolean);
  if (rest.length) crumbs.push({ href: pathname, label: rest[0] === "new" ? "New" : "Details" });
  return crumbs;
}

export const SIDEBAR_COOKIE = "pbc_admin_sidebar";

export interface SidebarPrefs {
  collapsed: boolean;
  closedGroups: string[];
}

/** Cookie value: "c" (collapsed) or "e", then the ids of closed groups — e.g. "e:website,admin". */
export function parseSidebarCookie(value: string | undefined): SidebarPrefs {
  const [mode, groups = ""] = (value ?? "").split(":");
  const ids = new Set(NAV_GROUPS.map((g) => g.id));
  return { collapsed: mode === "c", closedGroups: groups.split(",").filter((g) => ids.has(g)) };
}

export function serializeSidebarCookie(p: SidebarPrefs): string {
  return `${p.collapsed ? "c" : "e"}:${p.closedGroups.join(",")}`;
}
