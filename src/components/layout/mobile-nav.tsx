"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { LogIn, Menu, Search, User } from "lucide-react";
import { useId, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import type { NavData } from "./nav-types";

const row = "flex min-h-[3.25rem] items-center justify-between gap-3 py-3.5 text-[1.0625rem] font-medium text-ink transition-colors hover:text-brand";
const sub = "flex min-h-11 items-center py-2 text-[0.9375rem] text-ink-soft transition-colors hover:text-brand";

/**
 * A theme .mobile-nav group: a hairline row that opens with a "+". A real disclosure button (aria-expanded +
 * aria-controls) rather than <details>, so every browser and screen reader announces it as a button.
 */
function Group({ title, children, nested }: { title: string; children: React.ReactNode; nested?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className={nested ? "" : "border-b border-line"}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={`${nested ? sub : row} w-full justify-between text-left`}>
        {title}
        <span aria-hidden className={`${nested ? "text-lg" : "text-xl"} font-light leading-none transition-transform duration-300 ${open ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      <ul id={id} hidden={!open} className={nested ? "pb-1 pl-3.5" : "pb-3 pl-3.5"}>
        {children}
      </ul>
    </li>
  );
}

/** Mobile/tablet navigation: the theme's left drawer — logo head, hairline list, one dark action at the foot. */
export function MobileNav({ nav, user, onSearch, className }: { nav: NavData; user: { name: string } | null; onSearch: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Trigger asChild>
        <Button variant="ghost" size="icon" className={`-ml-2 lg:hidden ${className ?? ""}`} aria-label="Open menu">
          <Menu strokeWidth={1.7} />
        </Button>
      </D.Trigger>
      <SheetContent
        side="left"
        title={
          <>
            <span className="sr-only">Menu</span>
            <Logo decorative variant="compact" className="h-11" />
          </>
        }
        footer={
          <div className="grid gap-2.5">
            <Button asChild size="lg" block>
              <Link href="/contact">Contact &amp; quotations</Link>
            </Button>
            <Button asChild variant="secondary" size="lg" block>
              {user ? (
                <Link href="/account">
                  <User /> My account
                </Link>
              ) : (
                <Link href="/login">
                  <LogIn /> Sign in / register
                </Link>
              )}
            </Button>
          </div>
        }
      >
        <div className="p-[1.375rem]">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onSearch();
            }}
            className="mb-2 flex h-12 w-full items-center gap-3 border-b-2 border-ink text-left text-muted"
          >
            <Search className="size-5 text-ink" strokeWidth={1.7} /> Search products
          </button>
          <ul>
            <li className="border-b border-line">
              <Link href="/" className={row}>
                Home
              </Link>
            </li>
            <Group title="Shop by department">
              <li>
                <Link href="/shop" className={sub}>
                  All products
                </Link>
              </li>
              {nav.departments.map((d) =>
                d.children.length > 0 ? (
                  <Group key={d.slug} title={d.name} nested>
                    <li>
                      <Link href={`/shop/${d.slug}`} className={sub}>
                        All {d.name.toLowerCase()}
                      </Link>
                    </li>
                    {d.children.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/shop/${c.slug}`} className={sub}>
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </Group>
                ) : (
                  <li key={d.slug}>
                    <Link href={`/shop/${d.slug}`} className={sub}>
                      {d.name}
                    </Link>
                  </li>
                ),
              )}
            </Group>
            <Group title="Our companies">
              <li>
                <Link href="/divisions" className={sub}>
                  All companies
                </Link>
              </li>
              {nav.divisions.map((d) => (
                <li key={d.slug}>
                  <Link href={`/divisions/${d.slug}`} className={sub}>
                    {d.name}
                  </Link>
                </li>
              ))}
            </Group>
            {[
              { href: "/shop/chemicals", label: "Chemicals" },
              { href: "/shop/padel", label: "Padel" },
              { href: "/shop/shoes", label: "Shoes" },
              { href: "/services", label: "Services & fees" },
              { href: "/sourcing", label: "Tell us what you need" },
              { href: "/product-idea", label: "Submit your product idea" },
              { href: "/about", label: "About us" },
              { href: "/wishlist", label: "Wishlist" },
              ...(user ? [{ href: "/account/orders", label: "My orders" }] : []),
              { href: "/contact", label: "Contact" },
            ].map((l) => (
              <li key={l.href} className="border-b border-line">
                <Link href={l.href} className={row}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </SheetContent>
    </D.Root>
  );
}
