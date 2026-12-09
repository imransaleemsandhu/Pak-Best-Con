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
        <D.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-ink/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <D.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-0 z-[var(--z-dialog)] mx-auto flex max-h-[100dvh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-pop data-[state=open]:animate-slide-down sm:top-[8vh] sm:max-h-[80vh] sm:w-[calc(100vw-2rem)] sm:rounded-[var(--radius-lg)] sm:border sm:border-line"
        >
          <D.Title className="sr-only">Search products</D.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-5 shrink-0 text-muted" aria-hidden />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onKeyDown}
              type="search"
              role="combobox"
              aria-expanded={state.items.length > 0}
              aria-controls="search-results"
              aria-activedescendant={active >= 0 ? `search-opt-${active}` : undefined}
              aria-autocomplete="list"
              placeholder="Search by product, SKU, category or company…"
              className="h-16 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-muted focus:outline-none"
            />
            {state.status === "loading" && <Loader2 className="size-5 animate-spin text-muted" aria-label="Searching" />}
            <D.Close className="rounded-md p-2 text-muted hover:bg-cloud hover:text-ink" aria-label="Close search">
              <X className="size-5" />
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2" aria-live="polite">
            {state.status === "idle" && (
              <div className="p-3">
                <p className="eyebrow mb-3">Popular departments</p>
                <div className="flex flex-wrap gap-2">
                  {DEPARTMENTS.map((d) => (
                    <Link key={d.slug} href={`/shop/${d.slug}`} onClick={() => onOpenChange(false)} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-ink hover:border-brand hover:text-brand">
                      {d.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {state.status === "error" && <p className="p-6 text-center text-sm text-danger">Search is unavailable right now. Please try again.</p>}
            {state.status === "done" && state.items.length === 0 && (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <PackageSearch className="size-8 text-muted" aria-hidden />
                <p className="font-semibold text-ink">No products match “{debounced}”</p>
                <p className="text-sm text-muted">Try a product name, SKU (e.g. SC-GI/035) or a department.</p>
              </div>
            )}
            {state.items.length > 0 && (
              <ul id="search-results" role="listbox" ref={listRef} aria-label="Search results">
                {state.items.map((p, i) => (
                  <li key={p.id} id={`search-opt-${i}`} role="option" aria-selected={i === active} data-index={i}>
                    <Link
                      href={`/product/${p.slug}`}
                      onClick={() => onOpenChange(false)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex items-center gap-3 rounded-[var(--radius-sm)] p-2 ${i === active ? "bg-brand-soft" : "hover:bg-mist"}`}
                    >
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] border border-line bg-mist">
                        {p.image && <Image src={p.image.url} alt="" fill sizes="56px" className="object-contain p-1" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-ink">{p.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {p.category.name} · {p.division.shortName}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-ink tabular">{formatPrice(p.minPriceMinor)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {state.total > 0 && (
            <button type="button" onClick={goAll} className="flex items-center justify-between border-t border-line px-5 py-3.5 text-sm font-semibold text-brand hover:bg-mist">
              See all {state.total} result{state.total === 1 ? "" : "s"} for “{debounced}” <ArrowRight className="size-4" />
            </button>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
