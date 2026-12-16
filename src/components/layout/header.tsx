"use client";

import { Logo } from "@/components/brand/logo";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavigationMenu as NM } from "radix-ui";
import { Heart, LogOut, Package, Search, ShoppingBag, User, UserCircle2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menu";
import { SITE } from "@/config/site";
import { THEME_IMAGES } from "@/config/theme-images";
import { CartDrawer } from "@/features/cart/cart-drawer";
import { useCart } from "@/features/cart/cart-context";
import { useFavourites } from "@/features/favourites/favourites-context";
import { useSignOut } from "@/features/auth/sign-out";
import { SearchDialog } from "@/features/search/search-dialog";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { activeNavHref } from "./nav-active";
import type { NavData } from "./nav-types";

/** Theme nav item: 15px medium text; the current section and hover turn accent. A chevron marks mega menus. */
const triggerClass =
  "group inline-flex h-full items-center gap-2 whitespace-nowrap text-[0.9375rem] font-medium text-ink transition-colors hover:text-brand data-[state=open]:text-brand data-[active]:text-brand";
const chevron =
  "inline-block size-1.5 -translate-y-[3px] rotate-45 border-b-[1.5px] border-r-[1.5px] border-current transition-transform duration-300 group-data-[state=open]:translate-y-0 group-data-[state=open]:-rotate-[135deg]";
/** Theme .mega h4: 13px, 2px tracking, uppercase accent. */
const megaHeading = "mb-3.5 block text-[0.8125rem] font-semibold uppercase tracking-[0.125rem] text-brand";
const megaLink = "inline-flex min-h-7 items-center text-[0.9375rem] text-ink transition-colors hover:text-brand";

/** Plain header links after the two menus; `wide` ones only show from xl. */
const NAV_LINKS = [
  { href: "/shop/chemicals", label: "Chemicals" },
  { href: "/shop/padel", label: "Padel" },
  { href: "/shop/shoes", label: "Shoes" },
  { href: "/shop/surgical-instruments", label: "Surgical", wide: true },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About", wide: true },
  { href: "/contact", label: "Contact" },
] as const;
const NAV_HREFS = ["/shop", "/divisions", ...NAV_LINKS.map((l) => l.href)];

/**
 * Mega-menu panel motion. The panel (Radix viewport) only fades: it clips its overflow and Radix mounts the menu
 * into it one render after it opens, and Chrome's GPU compositor kept showing the empty first paint of a clipped
 * layer that was also moving — the menu appeared as a blank white box on first hover. The rise therefore plays on
 * the content itself, which exists when its animation starts; reduced motion gets a fade without travel.
 */
const megaContent = "absolute left-0 top-0 p-8 animate-fade-up motion-reduce:animate-fade-in";

/** Theme count badge on header icons. */
function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span key={count} className="absolute right-0.5 top-1 flex h-[1.125rem] min-w-[1.125rem] animate-pop-in items-center justify-center rounded-full bg-brand px-1 text-[0.6875rem] font-semibold text-white tabular">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function Header({ nav, user }: { nav: NavData; user: { name: string } | null }) {
  const pathname = usePathname();
  const { cart, setOpen } = useCart();
  const { ids: wishlistIds } = useFavourites();
  const wishlistCount = wishlistIds.size;
  const [stuck, setStuck] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { signOut } = useSignOut("CUSTOMER");
  // Open mega menu, remembered with the path it was opened on so a navigation closes it.
  const [menu, setMenu] = useState({ value: "", path: pathname });
  const openMenu = menu.path === pathname ? menu.value : "";
  const setOpenMenu = (value: string) => setMenu({ value, path: pathname });
  const contentRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const focusFirstPending = useRef<string | null>(null);
  // A click on a trigger navigates; the pointer still rests on it, so hover must not reopen that menu over the new
  // page until the pointer has left the trigger.
  const clickedTrigger = useRef<string | null>(null);
  const onMenuChange = (value: string) => {
    if (value && value === clickedTrigger.current) return;
    setOpenMenu(value);
  };
  const onTriggerClick = (e: ReactMouseEvent<HTMLElement>) => {
    clickedTrigger.current = e.currentTarget.dataset.menu ?? null;
    setOpenMenu("");
  };
  const onTriggerLeave = () => {
    clickedTrigger.current = null;
  };

  // After Arrow-Down opened a menu from the keyboard, move focus to its first link once Radix has mounted it.
  useEffect(() => {
    const value = focusFirstPending.current;
    if (!value || openMenu !== value) return;
    let frame = 0;
    let tries = 0;
    const focusFirst = () => {
      const link = contentRefs.current[value]?.querySelector<HTMLElement>("a[href]");
      if (link) {
        focusFirstPending.current = null;
        link.focus();
      } else if (tries++ < 10) frame = requestAnimationFrame(focusFirst);
    };
    frame = requestAnimationFrame(focusFirst);
    return () => cancelAnimationFrame(frame);
  }, [openMenu]);

  // Theme .site-header.is-stuck: a soft shadow once the page scrolls.
  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 10);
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

  const activeHref = activeNavHref(pathname, nav.departments, NAV_HREFS);
  const isActive = (href: string) => activeHref === href;
  // The menu triggers are links (Shop → /shop, Our companies → /divisions): hover opens the menu, a click navigates.
  // Enter follows the link, so Arrow-Down opens the menu from the keyboard (Radix only handles it once open).
  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const value = e.currentTarget.dataset.menu ?? "";
    if (e.key === "ArrowDown" && value && openMenu !== value) {
      e.preventDefault();
      focusFirstPending.current = value;
      setOpenMenu(value);
    }
  };
  const iconTone = "text-ink hover:bg-mist hover:text-ink";

  return (
    <header
      className={cn(
        "sticky top-0 z-[var(--z-header)] border-b border-line bg-white/95 backdrop-blur-[10px] transition-shadow duration-300",
        stuck && "shadow-[0_8px_30px_rgb(0_0_0/0.07)]",
      )}
    >
      <div className="container-wide flex h-[var(--header-h)] items-center gap-2.5 lg:gap-7">
        <MobileNav nav={nav} user={user} onSearch={() => setSearchOpen(true)} className={iconTone} />
        <Link href="/" className="flex shrink-0 items-center" aria-label={`${SITE.name} home`}>
          <Logo decorative variant="compact" className="h-11 sm:h-14" />
        </Link>

        <NM.Root className="relative hidden h-full flex-1 lg:flex" delayDuration={60} value={openMenu} onValueChange={onMenuChange}>
          <NM.List className="flex h-full items-center gap-5 xl:gap-7">
            <NM.Item value="shop" className="h-full">
              <NM.Trigger asChild>
                <Link href="/shop" className={triggerClass} data-active={isActive("/shop") || undefined} aria-current={isActive("/shop") ? "page" : undefined} data-menu="shop" onKeyDown={onTriggerKeyDown} onClick={onTriggerClick} onPointerLeave={onTriggerLeave}>
                  Shop
                  <span aria-hidden className={chevron} />
                </Link>
              </NM.Trigger>
              <NM.Content ref={(el) => { contentRefs.current.shop = el; }} className={cn(megaContent, "w-[min(53.75rem,80vw)]")}>
                <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_1.2fr] gap-7">
                  {/* Every root category is listed (three per row); the promo tile spans all rows. */}
                  {nav.departments.slice(0, 9).map((d) => (
                    <div key={d.slug}>
                      <NM.Link asChild>
                        <Link href={`/shop/${d.slug}`} className={cn(megaHeading, "hover:text-ink")}>
                          {d.name}
                        </Link>
                      </NM.Link>
                      <ul className="space-y-1">
                        {(d.children.length > 0 ? d.children.slice(0, 5) : [{ slug: d.slug, name: `All ${d.name.toLowerCase()}` }]).map((c) => (
                          <li key={c.slug}>
                            <NM.Link asChild>
                              <Link href={`/shop/${c.slug}`} className={megaLink}>
                                {c.name}
                              </Link>
                            </NM.Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <NM.Link asChild>
                    <Link href="/contact" style={{ gridRow: `1 / span ${Math.max(2, Math.ceil(Math.min(nav.departments.length, 9) / 3))}` }} className="group/promo relative col-start-4 flex min-h-[12.5rem] flex-col justify-end gap-2 overflow-hidden bg-brand-soft p-6 text-white">
                      <Image src={THEME_IMAGES.megaPromo.src} alt="" fill sizes="280px" className="object-cover transition-transform duration-700 group-hover/promo:scale-105" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <span className="relative text-[0.8125rem] font-semibold uppercase tracking-[0.1875rem] text-signal">Bulk &amp; export</span>
                      <b className="relative text-[1.375rem] font-semibold leading-tight">Ask for a quotation</b>
                    </Link>
                  </NM.Link>
                </div>
              </NM.Content>
            </NM.Item>
            <NM.Item value="companies" className="h-full">
              <NM.Trigger asChild>
                <Link href="/divisions" className={triggerClass} data-active={isActive("/divisions") || undefined} aria-current={isActive("/divisions") ? "page" : undefined} data-menu="companies" onKeyDown={onTriggerKeyDown} onClick={onTriggerClick} onPointerLeave={onTriggerLeave}>
                  Our companies
                  <span aria-hidden className={chevron} />
                </Link>
              </NM.Trigger>
              <NM.Content ref={(el) => { contentRefs.current.companies = el; }} className={cn(megaContent, "w-[min(46rem,80vw)]")}>
                <span className={megaHeading}>The PakBestCon group</span>
                <ul className="grid grid-cols-2 gap-x-7 gap-y-4">
                  {nav.divisions.map((d) => (
                    <li key={d.slug}>
                      <NM.Link asChild>
                        <Link href={`/divisions/${d.slug}`} className="group/div block">
                          <span className="block font-medium text-ink transition-colors group-hover/div:text-brand">{d.name}</span>
                          <span className="line-clamp-2 text-sm text-muted">{d.tagline}</span>
                        </Link>
                      </NM.Link>
                    </li>
                  ))}
                </ul>
                <NM.Link asChild>
                  <Link href="/divisions" className="link-ul mt-6 inline-block font-semibold text-ink">
                    All seven companies →
                  </Link>
                </NM.Link>
              </NM.Content>
            </NM.Item>
            {NAV_LINKS.map((l) => (
              <NM.Item key={l.href} className={cn("h-full", "wide" in l && l.wide && "hidden xl:block")}>
                <NM.Link asChild active={isActive(l.href)}>
                  <Link href={l.href} className={triggerClass} data-active={isActive(l.href) || undefined}>
                    {l.label}
                  </Link>
                </NM.Link>
              </NM.Item>
            ))}
          </NM.List>
          <div className="absolute -left-7 top-full flex justify-start">
            <NM.Viewport className="relative origin-top overflow-hidden bg-white shadow-pop transition-[width,height] duration-300 h-[var(--radix-navigation-menu-viewport-height)] w-[var(--radix-navigation-menu-viewport-width)] data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
          </div>
        </NM.Root>

        <div className="ml-auto flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className={iconTone} onClick={() => setSearchOpen(true)} aria-label="Search products" aria-keyshortcuts="Control+K /" title="Search (/)">
            <Search strokeWidth={1.7} />
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Account menu" className={cn("hidden sm:inline-flex", iconTone)}>
                  <UserCircle2 strokeWidth={1.7} />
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
            <Button asChild variant="ghost" size="icon" className={cn("hidden sm:inline-flex", iconTone)} aria-label="Sign in">
              <Link href="/login">
                <User strokeWidth={1.7} />
              </Link>
            </Button>
          )}

          <Button asChild variant="ghost" size="icon" className={cn("relative hidden min-[360px]:inline-flex", iconTone, isActive("/wishlist") && "text-brand")}>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} item${wishlistCount === 1 ? "" : "s"}`}>
              <Heart strokeWidth={1.7} />
              <CountBadge count={wishlistCount} />
            </Link>
          </Button>

          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={`Open cart, ${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}`} className={cn("relative", iconTone)}>
            <ShoppingBag strokeWidth={1.7} />
            <CountBadge count={cart.itemCount} />
          </Button>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartDrawer />
    </header>
  );
}
