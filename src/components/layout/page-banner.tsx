import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";

/**
 * Page heading block (theme .page-hero): breadcrumbs, h1 and an optional lead.
 * - `plain` (default): the soft-grey band used by shopping, account and legal pages.
 * - `night`: the ink band, for pages that introduce the business (companies, contact).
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
    <section className={cn(night ? "bg-ink text-white" : "bg-tile", className)}>
      <div className="container-wide py-[clamp(2.75rem,7vw,5.5rem)]">
        <Breadcrumbs items={crumbs} tone={night ? "dark" : "light"} />
        <h1 className={cn("text-h1 mt-2.5 max-w-4xl", night && "text-white!")}>{title}</h1>
        {intro && <div className={cn("text-lead mt-3.5 max-w-[40rem]", night && "text-night-muted!")}>{intro}</div>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
