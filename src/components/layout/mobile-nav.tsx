"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { ChevronRight, Heart, LogIn, Menu, Package, Phone, Search, User } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { Accordion } from "@/components/ui/choice";
import type { NavData } from "./nav-types";

/** Mobile/tablet navigation drawer — designed for touch, not a shrunken desktop menu. */
export function MobileNav({ nav, user, onSearch }: { nav: NavData; user: { name: string } | null; onSearch: () => void }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const link = "flex min-h-12 items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 font-medium text-ink hover:bg-mist";
  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Trigger asChild>
        <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </D.Trigger>
      <SheetContent
        side="left"
        title="Menu"
        footer={
          <div className="grid grid-cols-2 gap-2">
            {user ? (
              <Button asChild variant="secondary" size="md">
                <Link href="/account">
                  <User /> Account
                </Link>
              </Button>
            ) : (
              <Button asChild variant="secondary" size="md">
                <Link href="/login">
                  <LogIn /> Sign in
                </Link>
              </Button>
            )}
            <Button asChild size="md">
              <Link href="/contact">
                <Phone /> Contact
              </Link>
            </Button>
          </div>
        }
      >
        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onSearch();
            }}
            className="mb-4 flex h-12 w-full items-center gap-3 rounded-[var(--radius-sm)] border border-line bg-mist px-4 text-left text-muted"
          >
            <Search className="size-5" /> Search products
          </button>
          <p className="eyebrow px-3 pb-2">Shop</p>
          <Link href="/shop" className={link}>
            All products <ChevronRight className="size-4 text-muted" />
          </Link>
          <Accordion
            className="mb-4 border-y-0"
            items={nav.departments.map((d) => ({
              id: d.slug,
              title: <span className="px-3">{d.name}</span>,
              content: (
                <ul className="space-y-0.5 pl-3">
                  <li>
                    <Link href={`/shop/${d.slug}`} className={link}>
                      All {d.name}
                    </Link>
                  </li>
                  {d.children.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/shop/${c.slug}`} className={link}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ),
            }))}
          />
          <p className="eyebrow px-3 pb-2">Our companies</p>
          <ul className="mb-4">
            {nav.divisions.map((d) => (
              <li key={d.slug}>
                <Link href={`/divisions/${d.slug}`} className={link}>
                  <span className="flex items-center gap-3">
                    <span className="h-5 w-1 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                    {d.name}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {user && (
            <>
              <p className="eyebrow px-3 pb-2">Account</p>
              <Link href="/account/orders" className={link}>
                <span className="flex items-center gap-3">
                  <Package className="size-4 text-muted" /> Orders
                </span>
              </Link>
              <Link href="/account/favourites" className={link}>
                <span className="flex items-center gap-3">
                  <Heart className="size-4 text-muted" /> Favourites
                </span>
              </Link>
            </>
          )}
          <Link href="/about" className={link}>
            About PakBestCon
          </Link>
        </div>
      </SheetContent>
    </D.Root>
  );
}
