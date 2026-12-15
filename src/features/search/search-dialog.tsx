"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { ArrowRight, Loader2, PackageSearch, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEPARTMENTS } from "@/config/site";
import { useDebouncedValue } from "@/hooks/use-motion";
import { formatPrice } from "@/lib/money";
import type { ProductCardView } from "@/services/catalog/queries";

type State = { status: "idle" | "loading" | "done" | "error"; items: ProductCardView[]; total: number };

/** Search overlay: debounced (250 ms), aborts stale requests, keyboard-navigable results. */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const debounced = useDebouncedValue(q.trim(), 250);
  const [result, setResult] = useState<State & { q: string }>({ q: "", status: "idle", items: [], total: 0 });
  // Derived during render: short queries are idle; a result for an older query means we are loading.
  const state: State =
    debounced.length < 2 ? { status: "idle", items: [], total: 0 } : result.q !== debounced ? { ...result, status: "loading" } : result;
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (debounced.length < 2) return;
    const ctrl = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(debounced)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { items: ProductCardView[]; total: number }) => {
        setResult({ q: debounced, status: "done", items: d.items, total: d.total });
        setActive(-1);
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setResult({ q: debounced, status: "error", items: [], total: 0 });
      });
    return () => ctrl.abort();
  }, [debounced]);

  const goAll = () => {
    if (!q.trim()) return;
    onOpenChange(false);
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, state.items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = state.items[active];
      if (item) {
        onOpenChange(false);
        router.push(`/product/${item.slug}`);
      } else goAll();
    }
  };

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <D.Root
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setQ("");
      }}
    >
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-black/45 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
        {/* Theme .search-pop: a full-width panel that slides down from the top, a large underlined input, popular chips. */}
        <D.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-0 z-[var(--z-dialog)] flex max-h-[100dvh] flex-col bg-white py-6 shadow-pop data-[state=open]:animate-[slide-in-top_450ms_var(--ease-out-soft)_both] data-[state=closed]:animate-slide-up sm:max-h-[85vh] sm:py-9"
        >
          <D.Title className="sr-only">Search products</D.Title>
          <div className="container-wide flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-3 border-b-2 border-ink">
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                type="search"
                role="combobox"
                aria-label="Search products"
                aria-expanded={state.items.length > 0}
                aria-controls="search-results"
                aria-activedescendant={active >= 0 ? `search-opt-${active}` : undefined}
                aria-autocomplete="list"
                placeholder="Search forceps, GA3, rackets, loafers…"
                className="h-16 min-w-0 flex-1 bg-transparent py-3.5 text-[clamp(1.25rem,3vw,2.125rem)] text-ink placeholder:text-muted focus:outline-none"
              />
              {state.status === "loading" && <Loader2 className="size-5 animate-spin text-muted" aria-label="Searching" />}
              <button type="button" onClick={goAll} className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-mist" aria-label="Show all results">
                <Search className="size-[1.3125rem]" strokeWidth={1.7} />
              </button>
              <D.Close className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-mist" aria-label="Close search">
                <X className="size-[1.3125rem]" strokeWidth={1.7} />
              </D.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4" aria-live="polite">
              {state.status === "idle" && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1.5 text-muted">Popular:</span>
                  {DEPARTMENTS.map((d) => (
                    <Link key={d.slug} href={`/shop/${d.slug}`} onClick={() => onOpenChange(false)} className="inline-flex min-h-[2.375rem] items-center rounded-full border border-line bg-white px-4 text-sm text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">
                      {d.label}
                    </Link>
                  ))}
                </div>
              )}
              {state.status === "error" && <p className="py-6 text-center text-sm text-danger">Search is unavailable right now. Please try again.</p>}
              {state.status === "done" && state.items.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <PackageSearch className="size-8 text-muted" aria-hidden />
                  <p className="font-semibold text-ink">No products match “{debounced}”</p>
                  <p className="text-sm text-muted">Try a product name, SKU (e.g. SC-GI/035) or a department.</p>
                </div>
              )}
              {state.items.length > 0 && (
                <ul id="search-results" role="listbox" ref={listRef} aria-label="Search results" className="grid gap-x-8 md:grid-cols-2">
                  {state.items.map((p, i) => (
                    <li key={p.id} id={`search-opt-${i}`} role="option" aria-selected={i === active} data-index={i}>
                      <Link
                        href={`/product/${p.slug}`}
                        onClick={() => onOpenChange(false)}
                        onMouseEnter={() => setActive(i)}
                        className={`flex items-center gap-4 border-b border-line py-3 transition-colors ${i === active ? "text-brand" : "hover:text-brand"}`}
                      >
                        <span className="relative h-[4.75rem] w-[3.8rem] shrink-0 overflow-hidden bg-mist">
                          {p.image && <Image src={p.image.url} alt="" fill sizes="64px" className="object-cover" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs uppercase tracking-[0.09rem] text-muted">{p.category.name}</span>
                          <span className="block truncate font-medium">{p.name}</span>
                        </span>
                        <span className="shrink-0 font-semibold text-ink tabular">{formatPrice(p.minPriceMinor)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {state.total > 0 && (
              <button type="button" onClick={goAll} className="link-ul mt-5 flex items-center gap-2 self-start font-semibold text-ink">
                See all {state.total} result{state.total === 1 ? "" : "s"} for “{debounced}” <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
