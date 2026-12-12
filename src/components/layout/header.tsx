"use client";

import { Logo } from "@/components/brand/logo";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavigationMenu as NM } from "radix-ui";
import { ArrowRight, ChevronDown, Heart, LogOut, Package, Search, ShoppingBag, User, UserCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menu";
import { SITE } from "@/config/site";
import { CartDrawer } from "@/features/cart/cart-drawer";
import { useCart } from "@/features/cart/cart-context";
import { useFavourites } from "@/features/favourites/favourites-context";
import { useSignOut } from "@/features/auth/sign-out";
import { SearchDialog } from "@/features/search/search-dialog";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import type { NavData } from "./nav-types";

const triggerClass =
  "group inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[0.9375rem] xl:px-3.5 font-display font-medium text-ink transition-colors hover:bg-cloud data-[state=open]:bg-cloud";

export function Header({ nav, user }: { nav: NavData; user: { name: string } | null }) {
  const pathname = usePathname();
  const { cart, setOpen } = useCart();
  const { ids: wishlistIds } = useFavourites();
  const wishlistCount = wishlistIds.size;
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { signOut } = useSignOut("CUSTOMER");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // "/" or Ctrl/Cmd+K opens search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-[var(--z-header)] border-b bg-white/90 backdrop-blur-md transition-[box-shadow,border-color] duration-200 supports-[backdrop-filter]:bg-white/80",
        scrolled ? "border-line shadow-[0_6px_24px_-18px_rgb(15_31_23/0.35)]" : "border-transparent",
      )}
    >
      <div className="container-wide flex h-[var(--header-h)] items-center gap-2 lg:gap-6">
        <MobileNav nav={nav} user={user} onSearch={() => setSearchOpen(true)} />
        <Link href="/" className="mr-auto flex shrink-0 items-center lg:mr-0" aria-label={`${SITE.name} home`}>
          <Logo priority className="h-11 sm:h-12" />
        </Link>

        <NM.Root className="relative hidden flex-1 lg:flex" delayDuration={80}>
          <NM.List className="flex items-center gap-0.5">
            <NM.Item>
              <NM.Trigger className={cn(triggerClass, isActive("/shop") && "text-brand")}>
                Shop
                <ChevronDown className="size-4 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
              </NM.Trigger>
              <NM.Content className="absolute left-0 top-0 w-[min(56rem,calc(100vw-4rem))] p-6 data-[motion]:animate-fade-in">
                <div className="grid grid-cols-[1fr_15rem] gap-6">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-5 xl:grid-cols-3">
                    {nav.departments.map((d) => (
                      <div key={d.slug}>
                        <NM.Link asChild>
                          <Link href={`/shop/${d.slug}`} className="group/dept flex items-center gap-3 rounded-[var(--radius-sm)] p-1.5 hover:bg-mist">
                            {d.imagePath && (
                              <span className="relative size-11 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-mist">
                                <Image src={d.imagePath} alt="" fill sizes="44px" className="object-cover" />
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block font-semibold text-ink group-hover/dept:text-brand">{d.name}</span>
                              <span className="line-clamp-1 text-xs text-muted">{d.description}</span>
                            </span>
                          </Link>
                        </NM.Link>
                        {d.children.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 pl-[3.875rem]">
                            {d.children.map((c) => (
                              <li key={c.slug}>
                                <NM.Link asChild>
                                  <Link href={`/shop/${c.slug}`} className="block py-0.5 text-sm text-ink-soft hover:text-brand">
                                    {c.name}
                                  </Link>
                                </NM.Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                  <NM.Link asChild>
                    <Link href="/shop" className="group/all relative flex flex-col justify-end overflow-hidden rounded-[var(--radius-lg)] bg-brand-deep p-5 text-white">
                      <span className="relative font-mono text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-signal">Full catalogue</span>
                      <span className="relative mt-2 font-display text-xl font-semibold leading-tight">Browse every product across the group</span>
                      <span className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90">
                        Shop all <ArrowRight className="size-4 transition-transform group-hover/all:translate-x-1" />
                      </span>
                    </Link>
                  </NM.Link>
                </div>
              </NM.Content>
            </NM.Item>
            <NM.Item>
              <NM.Trigger className={cn(triggerClass, isActive("/divisions") && "text-brand")}>
                Our Companies
                <ChevronDown className="size-4 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
              </NM.Trigger>
              <NM.Content className="absolute left-0 top-0 w-[min(46rem,calc(100vw-4rem))] p-5 data-[motion]:animate-fade-in">
                <ul className="grid grid-cols-2 gap-1">
                  {nav.divisions.map((d) => (
                    <li key={d.slug}>
                      <NM.Link asChild>
                        <Link href={`/divisions/${d.slug}`} className="group/div flex gap-3 rounded-[var(--radius-sm)] p-3 hover:bg-mist">
                          <span className="mt-1 h-8 w-1 shrink-0 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                          <span>
                            <span className="block text-sm font-semibold text-ink group-hover/div:text-brand">{d.name}</span>
                            <span className="line-clamp-2 text-xs text-muted">{d.tagline}</span>
                          </span>
                        </Link>
                      </NM.Link>
                    </li>
                  ))}
                </ul>
                <NM.Link asChild>
                  <Link href="/divisions" className="mt-3 flex items-center justify-between rounded-[var(--radius-sm)] bg-mist px-4 py-3 text-sm font-semibold text-ink hover:text-brand">
                    About the PakBestCon group <ArrowRight className="size-4" />
                  </Link>
                </NM.Link>
              </NM.Content>
            </NM.Item>
            {[
              { href: "/shop/chemicals", label: "Chemicals" },
              { href: "/shop/padel", label: "Padel" },
              { href: "/shop/shoes", label: "Shoes" },
              { href: "/contact", label: "Contact" },
            ].map((l) => (
              <NM.Item key={l.href} className={l.href === "/contact" ? "hidden xl:block" : ""}>
                <NM.Link asChild active={isActive(l.href)}>
                  <Link href={l.href} className={cn(triggerClass, "data-[active]:text-brand")}>
                    {l.label}
                  </Link>
                </NM.Link>
              </NM.Item>
            ))}
          </NM.List>
          <div className="absolute left-0 top-full flex justify-start pt-2">
            <NM.Viewport className="relative origin-top overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-pop transition-[width,height] duration-200 h-[var(--radix-navigation-menu-viewport-height)] w-[var(--radix-navigation-menu-viewport-width)] data-[state=open]:animate-fade-in" />
          </div>
        </NM.Root>

        <div className="flex items-center gap-1">
          <Button variant="ghost" className="hidden h-10 gap-2 px-3 text-muted sm:inline-flex xl:w-52 xl:justify-start xl:border xl:border-line xl:bg-mist xl:font-sans xl:hover:bg-cloud" onClick={() => setSearchOpen(true)} aria-label="Search products" aria-keyshortcuts="Control+K /">
            <Search />
            <span className="hidden text-sm font-normal xl:inline">Search products</span>
            <kbd className="ml-auto hidden rounded border border-line bg-white px-1.5 text-[0.6875rem] font-medium text-muted xl:inline">/</kbd>
          </Button>
          <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setSearchOpen(true)} aria-label="Search products">
            <Search />
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Account menu" className="hidden sm:inline-flex">
                  <UserCircle2 />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Signed in as {user.name.split(" ")[0]}</DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link href="/account">
                    <User /> My account
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account/orders">
                    <Package /> Orders
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/wishlist">
                    <Heart /> Wishlist
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label="Sign in">
              <Link href="/login">
                <User />
              </Link>
            </Button>
          )}

          <Button asChild variant="ghost" size="icon" className={cn("relative hidden min-[360px]:inline-flex", isActive("/wishlist") && "text-brand")}>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} item${wishlistCount === 1 ? "" : "s"}`}>
              <Heart />
              {wishlistCount > 0 && (
                <span key={wishlistCount} className="absolute right-1 top-1 flex h-[1.125rem] min-w-[1.125rem] animate-pop-in items-center justify-center rounded-full bg-brand px-1 text-[0.6875rem] font-semibold text-white tabular">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </Link>
          </Button>

          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={`Open cart, ${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}`} className="relative">
            <ShoppingBag />
            {cart.itemCount > 0 && (
              <span key={cart.itemCount} className="absolute right-1 top-1 flex h-[1.125rem] min-w-[1.125rem] animate-pop-in items-center justify-center rounded-full bg-brand px-1 text-[0.6875rem] font-semibold text-white tabular">
                {cart.itemCount > 99 ? "99+" : cart.itemCount}
              </span>
            )}
          </Button>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartDrawer />
    </header>
  );
}
