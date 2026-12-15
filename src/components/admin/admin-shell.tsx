"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { ChevronDown, ChevronRight, ChevronsUpDown, ExternalLink, LogOut, Menu, PanelLeft, Search, UserCog } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { breadcrumbsFor, isActive, serializeSidebarCookie, SIDEBAR_COOKIE, visibleGroups, type NavGroup, type SidebarPrefs } from "@/components/admin/admin-nav";
import { CommandMenu } from "@/components/admin/command-menu";
import { SheetContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Tooltip } from "@/components/ui/menu";
import { useSignOut } from "@/features/auth/sign-out";
import type { Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface ShellUser {
  name: string;
  email: string;
  role: string;
}

const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrator", STAFF: "Staff" };
const roleLabel = (r: string) => ROLE_LABEL[r] ?? r.charAt(0) + r.slice(1).toLowerCase().replace(/_/g, " ");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "A";

function savePrefs(p: SidebarPrefs) {
  // Display preference only (not security-relevant); read on the server so the first paint matches.
  document.cookie = `${SIDEBAR_COOKIE}=${serializeSidebarCookie(p)}; path=/admin; max-age=31536000; SameSite=Lax`;
}

/** Sidebar navigation. `rail` renders icons only, with the label in a tooltip and as the accessible name. */
function NavList({ groups, rail, closed, onToggleGroup, onNavigate, light }: { groups: NavGroup[]; rail: boolean; closed: string[]; onToggleGroup?: (id: string) => void; onNavigate?: () => void; light?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className={cn("flex flex-col", rail ? "gap-2" : "gap-4")}>
      {groups.map((g) => {
        // A group holding the current page never hides it.
        const holdsActive = g.items.some((i) => isActive(i.href, pathname));
        const open = rail || !onToggleGroup || holdsActive || !closed.includes(g.id);
        const listId = `nav-${g.id}`;
        return (
          <div key={g.id}>
            {rail ? (
              <div className="mx-auto mb-1 h-px w-6 bg-night-line first:hidden" aria-hidden />
            ) : onToggleGroup && !holdsActive ? (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => onToggleGroup(g.id)}
                className="group/g flex h-9 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 pt-2 text-[0.6875rem] font-medium uppercase tracking-[0.125rem] text-[#8f8f8f] hover:text-white focus-visible:outline-2 focus-visible:outline-signal"
              >
                {g.label}
                <ChevronDown className={cn("size-3.5 transition-transform motion-reduce:transition-none", !open && "-rotate-90")} aria-hidden />
              </button>
            ) : (
              <p className={cn("flex h-9 items-center px-3 pt-2 text-[0.6875rem] font-medium uppercase tracking-[0.125rem]", light ? "text-muted" : "text-[#8f8f8f]")}>{g.label}</p>
            )}
            {open && (
              <ul id={listId} className="space-y-0.5">
                {g.items.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href, pathname);
                  const link = (
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      aria-label={rail ? label : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-[8px] text-[0.9375rem] font-medium transition-colors duration-[250ms] focus-visible:outline-2 focus-visible:outline-signal",
                        rail ? "mx-auto size-11 justify-center" : "min-h-11 px-3",
                        light ? (active ? "bg-ink text-white hover:text-white" : "text-ink-soft hover:bg-cloud hover:text-ink") : active ? "bg-white text-ink hover:text-ink" : "text-night-muted hover:bg-[#262626] hover:text-white",
                      )}
                    >
                      <Icon className="size-[1.1875rem] shrink-0" aria-hidden />
                      {!rail && <span className="truncate">{label}</span>}
                    </Link>
                  );
                  return (
                    <li key={href}>
                      {rail ? (
                        <Tooltip content={label} side="right">
                          {link}
                        </Tooltip>
                      ) : (
                        link
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Brand({ rail }: { rail: boolean }) {
  return (
    <Link href="/admin" aria-label={rail ? "PakBestCon admin dashboard" : undefined} className={cn("flex h-[4.375rem] items-center gap-3 rounded-[var(--radius-sm)] text-white hover:text-white focus-visible:outline-2 focus-visible:outline-signal", rail ? "justify-center" : "px-3")}>
      <Logo decorative variant="dark" className="h-9 shrink-0" />
      {!rail && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-lg font-semibold text-white">PakBestCon</span>
          <span className="block text-[0.6875rem] font-medium uppercase tracking-[0.125rem] text-[#8f8f8f]">Admin</span>
        </span>
      )}
    </Link>
  );
}

/** Account menu: profile, website, sign out. */
function UserMenu({ user, rail, align = "start", dark }: { user: ShellUser; rail?: boolean; align?: "start" | "end"; dark?: boolean }) {
  const { signOut, pending } = useSignOut("ADMIN");
  const avatar = (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-white" aria-hidden>
      {initials(user.name)}
    </span>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account: ${user.name}`}
        className={cn(
          "flex items-center gap-2.5 rounded-[var(--radius-md)] text-left outline-none focus-visible:outline-2 focus-visible:outline-signal",
          dark ? "hover:bg-[#262626] data-[state=open]:bg-[#262626]" : "hover:bg-cloud data-[state=open]:bg-cloud",
          rail ? "mx-auto size-11 justify-center" : "min-h-12 w-full px-2",
        )}
      >
        {avatar}
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate text-sm font-medium", dark ? "text-white" : "text-ink")}>{user.name}</span>
              <span className={cn("block truncate text-xs", dark ? "text-night-muted" : "text-muted")}>{user.email}</span>
            </span>
            <ChevronsUpDown className={cn("size-4 shrink-0", dark ? "text-night-muted" : "text-muted")} aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={rail ? "right" : "top"} className="w-60">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <span className="block truncate font-sans text-sm font-medium text-ink">{user.name}</span>
          <span className="block truncate font-sans text-xs font-normal text-muted">{roleLabel(user.role)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/admin/profile">
            <UserCog /> Profile & security
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href="/" target="_blank" rel="noopener">
            <ExternalLink /> View website
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(e) => {
            e.preventDefault();
            signOut();
          }}
        >
          <LogOut /> {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Breadcrumbs() {
  const crumbs = breadcrumbsFor(usePathname());
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            // On small screens only the current page is shown.
            <li key={c.href + i} className={cn("flex min-w-0 items-center gap-1.5", !last && "hidden sm:flex")}>
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted" aria-hidden />}
              {last ? (
                <span aria-current="page" className="truncate font-medium text-ink">{c.label}</span>
              ) : (
                <Link href={c.href} className="truncate text-muted hover:text-ink">{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AdminShell({ user, permissions, initialPrefs, children }: { user: ShellUser; permissions: Permission[]; initialPrefs: SidebarPrefs; children: ReactNode }) {
  const groups = visibleGroups(permissions);
  const [prefs, setPrefs] = useState(initialPrefs);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setSheetOpen(false);
  }

  const update = useCallback((next: SidebarPrefs) => {
    setPrefs(next);
    savePrefs(next);
  }, []);
  const toggleGroup = (id: string) => update({ ...prefs, closedGroups: prefs.closedGroups.includes(id) ? prefs.closedGroups.filter((g) => g !== id) : [...prefs.closedGroups, id] });
  const rail = prefs.collapsed;

  return (
    <div className={cn("min-h-dvh bg-mist lg:grid", rail ? "lg:grid-cols-[4.25rem_minmax(0,1fr)]" : "lg:grid-cols-[16.5rem_minmax(0,1fr)]")}>
      {/* Theme admin .side: the ink sidebar, white pill for the current page. */}
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-dvh flex-col bg-ink text-night-muted lg:flex">
        <div className={cn("shrink-0", rail ? "px-2" : "px-3")}>
          <Brand rail={rail} />
        </div>
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain py-2 [scrollbar-color:#3a3a3a_transparent]", rail ? "px-2" : "px-3")}>
          <NavList groups={groups} rail={rail} closed={prefs.closedGroups} onToggleGroup={toggleGroup} />
        </div>
        <div className={cn("shrink-0 border-t border-night-raised py-3", rail ? "px-2" : "px-3")}>
          <UserMenu user={user} rail={rail} dark />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-[var(--z-header)] flex h-16 items-center gap-2 border-b border-line bg-mist/95 px-3 backdrop-blur-[8px] sm:px-[clamp(1rem,3vw,2rem)] lg:h-[4.375rem]">
          {/* Mobile: open the navigation sheet. */}
          <D.Root open={sheetOpen} onOpenChange={setSheetOpen}>
            <D.Trigger asChild>
              <button type="button" aria-label="Open navigation" className="grid size-11 place-items-center rounded-[var(--radius-sm)] text-ink-soft hover:bg-cloud focus-visible:outline-2 focus-visible:outline-brand lg:hidden">
                <Menu className="size-5" aria-hidden />
              </button>
            </D.Trigger>
            <SheetContent side="left" title="PakBestCon Admin" className="max-w-[18rem]" footer={<UserMenu user={user} align="start" />}>
              <div className="p-3">
                <NavList groups={groups} rail={false} closed={[]} onNavigate={() => setSheetOpen(false)} light />
              </div>
            </SheetContent>
          </D.Root>
          {/* Desktop: collapse to the icon rail. */}
          <Tooltip content={rail ? "Expand sidebar" : "Collapse sidebar"} side="bottom">
            <button
              type="button"
              aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={rail}
              onClick={() => update({ ...prefs, collapsed: !rail })}
              className="hidden size-9 place-items-center rounded-[var(--radius-sm)] text-ink-soft hover:bg-cloud focus-visible:outline-2 focus-visible:outline-brand lg:grid"
            >
              <PanelLeft className="size-4" aria-hidden />
            </button>
          </Tooltip>
          <span className="mx-1 hidden h-5 w-px bg-line lg:block" aria-hidden />
          <div className="min-w-0 flex-1">
            <Breadcrumbs />
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search the admin"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex size-11 items-center justify-center gap-2.5 rounded-[var(--radius-md)] text-[0.9375rem] text-muted hover:bg-cloud hover:text-ink focus-visible:outline-2 focus-visible:outline-brand sm:h-11 sm:w-72 sm:justify-start sm:border sm:border-line sm:bg-white sm:px-3.5"
          >
            <Search className="size-4 shrink-0" aria-hidden />
            <span className="hidden flex-1 text-left sm:inline">Search…</span>
            <kbd className="hidden rounded border border-line bg-mist px-1.5 text-[0.6875rem] font-medium sm:inline">Ctrl K</kbd>
          </button>
        </header>
        <main id="main" className="mx-auto w-full max-w-[90rem] flex-1 p-[clamp(1.125rem,3vw,2rem)]">
          {children}
        </main>
      </div>
      <CommandMenu groups={groups} open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
