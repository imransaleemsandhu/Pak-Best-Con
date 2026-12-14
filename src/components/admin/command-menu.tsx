"use client";

import { useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { CornerDownLeft, Search } from "lucide-react";
import { useEffect, useId, useMemo, useState, type ComponentType } from "react";
import type { NavGroup } from "@/components/admin/admin-nav";
import { cn } from "@/lib/utils";

interface Command {
  id: string;
  label: string;
  group: string;
  href: string;
  icon?: ComponentType<{ className?: string }>;
}

/** Searches that hand the query to a list page's existing `q` filter (the server applies permissions again). */
const SEARCHES = [
  { href: "/admin/orders", label: "orders", match: "/admin/orders" },
  { href: "/admin/products", label: "products", match: "/admin/products" },
  { href: "/admin/customers", label: "customers", match: "/admin/customers" },
];

/** Command search: jump to any admin page the user may open, or search a list. Opens with ⌘K / Ctrl K. */
export function CommandMenu({ groups, open, onOpenChange }: { groups: NavGroup[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const commands = useMemo<Command[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: Command[] = groups.flatMap((g) =>
      g.items
        .filter((i) => !q || `${i.label} ${g.label} ${i.keywords ?? ""}`.toLowerCase().includes(q))
        .map((i) => ({ id: i.href, label: i.label, group: "Go to", href: i.href, icon: i.icon })),
    );
    const allowed = new Set(groups.flatMap((g) => g.items.map((i) => i.href)));
    const searches: Command[] = q
      ? SEARCHES.filter((s) => allowed.has(s.match)).map((s) => ({ id: `search:${s.href}`, label: `Search ${s.label} for “${query.trim()}”`, group: "Search", href: `${s.href}?q=${encodeURIComponent(query.trim())}`, icon: Search }))
      : [];
    return [...pages, ...searches];
  }, [groups, query]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onOpenChange(false);
    router.push(c.href);
  };

  const active = commands[Math.min(index, commands.length - 1)];
  const grouped = [...new Set(commands.map((c) => c.group))];

  return (
    <D.Root
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setQuery("");
          setIndex(0);
        }
      }}
    >
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-ink/30 data-[state=open]:animate-fade-in" />
        <D.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-[var(--z-dialog)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-pop outline-none data-[state=open]:animate-pop-in"
        >
          <D.Title className="sr-only">Search the admin</D.Title>
          <div className="flex items-center gap-2 border-b border-line px-4">
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={active ? `${listId}-${active.id}` : undefined}
              aria-label="Search pages or records"
              placeholder="Go to a page, or search orders, products, customers…"
              value={query}
              maxLength={100}
              onChange={(e) => {
                setQuery(e.target.value);
                setIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setIndex((i) => (commands.length ? (i + 1) % commands.length : 0));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setIndex((i) => (commands.length ? (i - 1 + commands.length) % commands.length : 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  run(active);
                }
              }}
              className="h-12 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
            <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[0.6875rem] text-muted sm:block">Esc</kbd>
          </div>
          <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain p-1.5">
            {commands.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matching pages.</li>}
            {grouped.map((g) => (
              <li key={g} role="presentation">
                <p className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted" aria-hidden>{g}</p>
                <ul role="group" aria-label={g}>
                  {commands
                    .filter((c) => c.group === g)
                    .map((c) => {
                      const selected = c === active;
                      const Icon = c.icon;
                      return (
                        <li
                          key={c.id}
                          id={`${listId}-${c.id}`}
                          role="option"
                          aria-selected={selected}
                          onPointerMove={() => setIndex(commands.indexOf(c))}
                          onClick={() => run(c)}
                          className={cn("flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-sm", selected ? "bg-brand-soft text-brand-strong" : "text-ink")}
                        >
                          {Icon && <Icon className={cn("size-4 shrink-0", selected ? "text-brand" : "text-muted")} />}
                          <span className="min-w-0 flex-1 truncate">{c.label}</span>
                          {selected && <CornerDownLeft className="size-3.5 text-brand" aria-hidden />}
                        </li>
                      );
                    })}
                </ul>
              </li>
            ))}
          </ul>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
