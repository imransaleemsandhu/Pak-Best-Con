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
function NavList({ groups, rail, closed, onToggleGroup, onNavigate }: { groups: NavGroup[]; rail: boolean; closed: string[]; onToggleGroup?: (id: string) => void; onNavigate?: () => void }) {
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
              <div className="mx-auto mb-1 h-px w-6 bg-line first:hidden" aria-hidden />
            ) : onToggleGroup && !holdsActive ? (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => onToggleGroup(g.id)}
                className="group/g flex h-8 w-full items-center justify-between rounded-[var(--radius-sm)] px-2 text-xs font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                {g.label}
                <ChevronDown className={cn("size-3.5 transition-transform motion-reduce:transition-none", !open && "-rotate-90")} aria-hidden />
              </button>
            ) : (
              <p className="flex h-8 items-center px-2 text-xs font-medium text-muted">{g.label}</p>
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
                        "flex items-center gap-2.5 rounded-[var(--radius-sm)] text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand",
                        rail ? "mx-auto size-10 justify-center" : "min-h-9 px-2",
                        active ? "bg-brand-soft font-medium text-brand-strong" : "text-ink-soft hover:bg-cloud hover:text-ink",
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0", active ? "text-brand" : "text-muted")} aria-hidden />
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
    <Link href="/admin" aria-label={rail ? "PakBestCon admin dashboard" : undefined} className={cn("flex h-12 items-center gap-2.5 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-brand", rail ? "justify-center" : "px-2")}>
      <Logo decorative className="h-8 shrink-0" />
      {!rail && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-display text-sm font-semibold text-ink">PakBestCon</span>
          <span className="block text-xs text-muted">Admin</span>
        </span>
      )}
    </Link>
  );
}

/** Account menu: profile, website, sign out. */
function UserMenu({ user, rail, align = "start" }: { user: ShellUser; rail?: boolean; align?: "start" | "end" }) {
  const { signOut, pending } = useSignOut("ADMIN");
  const avatar = (
    <span className="grid size-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-brand-deep text-xs font-semibold text-white" aria-hidden>
      {initials(user.name)}
    </span>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account: ${user.name}`}
        className={cn(
          "flex items-center gap-2.5 rounded-[var(--radius-md)] text-left outline-none hover:bg-cloud focus-visible:outline-2 focus-visible:outline-brand data-[state=open]:bg-cloud",
          rail ? "mx-auto size-11 justify-center" : "min-h-12 w-full px-2",
        )}
      >
        {avatar}
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">{user.name}</span>
              <span className="block truncate text-xs text-muted">{user.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden />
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
    <div className={cn("min-h-dvh bg-mist lg:grid", rail ? "lg:grid-cols-[3.75rem_minmax(0,1fr)]" : "lg:grid-cols-[16rem_minmax(0,1fr)]")}>
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white lg:flex">
        <div className={cn("shrink-0 border-b border-line", rail ? "px-2" : "px-3")}>
          <Brand rail={rail} />
        </div>
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain py-3", rail ? "px-2" : "px-3")}>
          <NavList groups={groups} rail={rail} closed={prefs.closedGroups} onToggleGroup={toggleGroup} />
        </div>
        <div className={cn("shrink-0 border-t border-line py-2", rail ? "px-2" : "px-3")}>
          <UserMenu user={user} rail={rail} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-[var(--z-header)] flex h-14 items-center gap-2 border-b border-line bg-white/90 px-3 backdrop-blur supports-[backdrop-filter]:bg-white/75 sm:px-4 lg:h-12">
          {/* Mobile: open the navigation sheet. */}
          <D.Root open={sheetOpen} onOpenChange={setSheetOpen}>
            <D.Trigger asChild>
              <button type="button" aria-label="Open navigation" className="grid size-11 place-items-center rounded-[var(--radius-sm)] text-ink-soft hover:bg-cloud focus-visible:outline-2 focus-visible:outline-brand lg:hidden">
                <Menu className="size-5" aria-hidden />
              </button>
            </D.Trigger>
            <SheetContent side="left" title="PakBestCon Admin" className="max-w-[18rem]" footer={<UserMenu user={user} align="start" />}>
              <div className="p-3">
                <NavList groups={groups} rail={false} closed={[]} onNavigate={() => setSheetOpen(false)} />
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
            className="flex size-11 items-center justify-center gap-2 rounded-[var(--radius-md)] text-sm text-muted hover:bg-cloud hover:text-ink focus-visible:outline-2 focus-visible:outline-brand sm:h-9 sm:w-56 sm:justify-start sm:border sm:border-line sm:bg-white sm:px-3"
          >
            <Search className="size-4 shrink-0" aria-hidden />
            <span className="hidden flex-1 text-left sm:inline">Search…</span>
            <kbd className="hidden rounded border border-line bg-mist px-1.5 text-[0.6875rem] font-medium sm:inline">Ctrl K</kbd>
          </button>
        </header>
        <main id="main" className="mx-auto w-full max-w-[90rem] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      <CommandMenu groups={groups} open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
