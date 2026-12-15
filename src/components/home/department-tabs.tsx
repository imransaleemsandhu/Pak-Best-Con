"use client";

import { useId, useState } from "react";
import { ProductCard } from "@/components/products/product-card";
import { cn } from "@/lib/utils";
import type { ProductCardView } from "@/services/catalog/queries";

export interface DepartmentTab {
  slug: string;
  name: string;
  products: ProductCardView[];
}

/**
 * Theme "Trending now" tabs: pill tab list (ink when selected) and a product grid per department that fades up when
 * shown. WAI-ARIA tabs pattern: arrow keys, Home and End move between tabs; only the selected panel is rendered.
 */
export function DepartmentTabs({ tabs, headingId }: { tabs: DepartmentTab[]; headingId: string }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const select = (i: number) => {
    const next = (i + tabs.length) % tabs.length;
    setActive(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };
  const tab = tabs[active];
  if (!tab) return null;
  return (
    <>
      <div role="tablist" aria-labelledby={headingId} className="scrollbar-none -mx-[var(--gutter)] flex max-w-[100vw] gap-1 overflow-x-auto px-[var(--gutter)] sm:mx-0 sm:inline-flex sm:max-w-full sm:flex-wrap sm:rounded-[1.875rem] sm:bg-white sm:p-1">
        {tabs.map((t, i) => (
          <button
            key={t.slug}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`${id}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") select(active + 1);
              else if (e.key === "ArrowLeft") select(active - 1);
              else if (e.key === "Home") select(0);
              else if (e.key === "End") select(tabs.length - 1);
              else return;
              e.preventDefault();
            }}
            className={cn("min-h-11 shrink-0 whitespace-nowrap rounded-[1.375rem] px-[1.375rem] font-medium transition-colors duration-300", i === active ? "bg-ink text-white" : "bg-white text-ink hover:text-brand sm:bg-transparent")}
          >
            {t.name}
          </button>
        ))}
      </div>
      <ul
        key={tab.slug}
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${active}`}
        className="w-full basis-full mt-[clamp(1.75rem,4vw,2.75rem)] grid animate-fade-up grid-cols-2 gap-x-3 gap-y-[1.375rem] sm:gap-x-6 sm:gap-y-11 lg:grid-cols-4"
      >
        {tab.products.map((p) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} className="h-full" />
          </li>
        ))}
      </ul>
    </>
  );
}
