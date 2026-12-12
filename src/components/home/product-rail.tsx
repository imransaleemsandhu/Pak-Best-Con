"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Horizontal product rail on native scrolling (scroll-snap, touch and trackpad friendly, no scroll hijacking).
 * Previous/next buttons page by the visible width and disable themselves at either end.
 */
export function ProductRail({ label, children }: { label: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  const page = (dir: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  const btn =
    "grid size-11 place-items-center rounded-[var(--radius-md)] border border-line-strong bg-white text-ink transition-colors hover:border-ink disabled:cursor-default disabled:opacity-35 disabled:hover:border-line-strong";
  return (
    <div>
      <div className="mb-5 flex justify-end gap-2">
        <button type="button" className={btn} onClick={() => page(-1)} disabled={edges.start} aria-label={`Previous ${label}`}>
          <ArrowLeft className="size-4" aria-hidden />
        </button>
        <button type="button" className={btn} onClick={() => page(1)} disabled={edges.end} aria-label={`Next ${label}`}>
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
      <ul ref={list} aria-label={label} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:gap-6 lg:scroll-px-8 lg:px-8">
        {children}
      </ul>
    </div>
  );
}
