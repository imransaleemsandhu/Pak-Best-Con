"use client";

import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { Boxes, Building2, ExternalLink, FileText, FolderTree, Gauge, Image as ImageIcon, Inbox, LogOut, Menu, Package, Ruler, Settings, ShoppingCart, Tags, UserCog, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { SignOutButton } from "@/features/auth/sign-out";
import type { Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: typeof Gauge; permission: Permission; group: string }[] = [
  { href: "/admin", label: "Dashboard", icon: Gauge, permission: "dashboard:read", group: "Overview" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, permission: "orders:read", group: "Sales" },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, permission: "enquiries:read", group: "Sales" },
  { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers:read", group: "Sales" },
  { href: "/admin/users", label: "Users", icon: UserCog, permission: "users:read", group: "Sales" },
  { href: "/admin/products", label: "Products", icon: Package, permission: "products:read", group: "Catalogue" },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, permission: "inventory:write", group: "Catalogue" },
  { href: "/admin/size-charts", label: "Size charts", icon: Ruler, permission: "sizecharts:write", group: "Catalogue" },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: "categories:write", group: "Catalogue" },
  { href: "/admin/brands", label: "Brands", icon: Tags, permission: "brands:write", group: "Catalogue" },
  { href: "/admin/media", label: "Media", icon: ImageIcon, permission: "media:write", group: "Catalogue" },
  { href: "/admin/content", label: "Content", icon: FileText, permission: "content:write", group: "Website" },
  { href: "/admin/divisions", label: "Companies", icon: Building2, permission: "content:write", group: "Website" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings:write", group: "Website" },
];

function NavList({ permissions, onNavigate }: { permissions: Permission[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = NAV.filter((n) => permissions.includes(n.permission));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label="Admin" className="space-y-6">
      {groups.map((g) => (
        <div key={g}>
          <p className="mb-1.5 px-3 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-white/45">{g}</p>
          <ul className="space-y-0.5">
            {items
              .filter((i) => i.group === g)
              .map(({ href, label, icon: Icon }) => {
                const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex min-h-10 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors", active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white")}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden /> {label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 px-3">
      <Logo variant="dark" decorative className="h-9" />
      <span className="font-display text-[0.9375rem] font-semibold text-white">
        PakBestCon <span className="font-sans text-xs font-medium text-white/50">Admin</span>
      </span>
    </Link>
  );
}

export function AdminShell({ user, permissions, children }: { user: { name: string; email: string; role: string }; permissions: Permission[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-4">
      <Link href="/admin/profile" className="flex min-h-10 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm text-white/70 hover:bg-white/6 hover:text-white">
        <UserCog className="size-4" aria-hidden />
        <span className="min-w-0">
          <span className="block truncate font-medium text-white">{user.name}</span>
          <span className="block truncate text-xs">{user.role.toLowerCase()}</span>
        </span>
      </Link>
      <a href="/" target="_blank" rel="noopener" className="flex min-h-10 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm text-white/70 hover:bg-white/6 hover:text-white">
        <ExternalLink className="size-4" aria-hidden /> View website
      </a>
      <SignOutButton area="ADMIN" className="flex min-h-10 w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm text-white/70 hover:bg-white/6 hover:text-white disabled:opacity-60">
        <LogOut className="size-4" aria-hidden /> Sign out
      </SignOutButton>
    </div>
  );
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto bg-brand-deep p-4 lg:flex">
        <Brand />
        <div className="flex-1">
          <NavList permissions={permissions} />
        </div>
        {footer}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-[var(--z-header)] flex h-14 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open admin menu" className="-ml-2">
                <Menu />
              </Button>
            </D.Trigger>
            <SheetContent side="left" title="Admin menu" className="bg-brand-deep text-white [&_h2]:text-white">
              <div className="flex min-h-full flex-col gap-6 p-4">
                <Brand />
                <NavList permissions={permissions} onNavigate={() => setOpen(false)} />
                <div className="mt-auto">{footer}</div>
              </div>
            </SheetContent>
          </D.Root>
          <Link href="/admin" className="flex items-center gap-2">
            <Logo decorative className="h-8" />
            <span className="font-display font-semibold">PakBestCon Admin</span>
          </Link>
        </header>
        <main id="main" className="mx-auto w-full max-w-[90rem] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
