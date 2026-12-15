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
  // Theme .acc-nav: a hairline-boxed list, the current page in ink.
  const item = "flex min-h-[3.25rem] shrink-0 items-center gap-2.5 whitespace-nowrap border-line px-5 text-[0.9375rem] font-medium transition-colors lg:border-b";
  return (
    <nav aria-label="Account" className="scrollbar-none -mx-[var(--gutter)] flex overflow-x-auto border-y border-line px-[var(--gutter)] lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:border lg:border-b-0 lg:px-0">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-ink text-white" : "text-ink hover:bg-tile")}>
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        );
      })}
      <div className="lg:border-b lg:border-line">
        <SignOutButton area="CUSTOMER" className={cn(item, "w-full text-ink-soft hover:bg-tile hover:text-danger disabled:opacity-60 lg:border-b-0")}>
          <LogOut className="size-4" aria-hidden /> Sign out
        </SignOutButton>
      </div>
    </nav>
  );
}
