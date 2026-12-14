import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";

/**
 * Page heading block. Two deliberate treatments, so pages do not all open the same way:
 * - `plain` (default): breadcrumbs, a left-aligned h1 and optional intro on the page background. For shopping and
 *   account pages (shop, categories, cart, checkout, account, wishlist, legal), where the content is the point.
 * - `night`: a dark band for pages that introduce the business (companies, contact).
 * `children` renders below the intro (e.g. sub-category links).
 */
export function PageBanner({
  title,
  crumbs,
  intro,
  children,
  tone = "plain",
  className,
}: {
  title: ReactNode;
  crumbs: { href: string; label: string }[];
  intro?: ReactNode;
  children?: ReactNode;
  tone?: "plain" | "night";
  className?: string;
}) {
  const night = tone === "night";
  return (
    <section className={cn(night ? "bg-night text-white" : "border-b border-line", className)}>
      <div className={cn("container-wide", night ? "py-12 sm:py-16" : "pb-8 pt-6 sm:pb-10 sm:pt-8")}>
        <Breadcrumbs items={crumbs} tone={night ? "dark" : "light"} />
        <h1 className={cn("text-h1 max-w-4xl", night ? "mt-5 text-white!" : "mt-4")}>{title}</h1>
        {intro && <div className={cn("mt-3 max-w-2xl leading-relaxed", night ? "text-[1.0625rem] text-night-muted" : "text-ink-soft")}>{intro}</div>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
