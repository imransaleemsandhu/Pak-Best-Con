"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, KeyRound, LogOut, MapPin, Package, User } from "lucide-react";
import { SignOutButton } from "@/features/auth/sign-out";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Profile", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/favourites", label: "Wishlist", icon: Heart },
  { href: "/account/security", label: "Password", icon: KeyRound },
];

export function AccountNav() {
  const pathname = usePathname();
  const item = "flex min-h-11 shrink-0 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors";
  return (
    <nav aria-label="Account" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-tile font-semibold text-ink" : "text-ink-soft hover:bg-tile hover:text-ink")}>
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        );
      })}
      <div className="lg:mt-4 lg:border-t lg:border-line lg:pt-4">
        <SignOutButton area="CUSTOMER" className={cn(item, "w-full text-ink-soft hover:bg-danger-soft hover:text-danger disabled:opacity-60")}>
          <LogOut className="size-4" aria-hidden /> Sign out
        </SignOutButton>
      </div>
    </nav>
  );
}
