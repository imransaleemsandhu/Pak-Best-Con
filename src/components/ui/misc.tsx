import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { discountPercent, formatPrice } from "@/lib/money";

const badgeTones = {
  neutral: "bg-cloud text-ink-soft",
  brand: "bg-brand-soft text-brand-strong",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  signal: "bg-brand-soft text-brand-strong",
  dark: "bg-ink text-white",
} as const;

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: keyof typeof badgeTones }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-[2px] px-2 py-0.5 text-xs font-medium", badgeTones[tone], className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function Price({ minor, compareAt, from, size = "md", className }: { minor: number | null; compareAt?: number | null; from?: boolean; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "text-[0.9375rem]", md: "text-base", lg: "text-[1.625rem]" };
  if (minor === null) return <span className={cn("font-semibold text-ink", size === "lg" ? "text-xl" : "text-[0.9375rem]", className)}>Price on request</span>;
  const off = discountPercent(minor, compareAt);
  // On sale: the current price in the sale red, the earlier price struck through (the % badge only at large size).
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 tabular", className)}>
      {from && <span className="text-xs font-medium text-muted">From</span>}
      <span className={cn("font-display font-semibold", off !== null ? "text-sale" : "text-ink", sizes[size])}>{formatPrice(minor)}</span>
      {off !== null && compareAt && (
        <>
          <span className="text-sm text-muted line-through">
            <span className="sr-only">was </span>
            {formatPrice(compareAt)}
          </span>
          {size === "lg" && <Badge tone="danger">−{off}%</Badge>}
        </>
      )}
    </span>
  );
}

export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-mist/60 px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 flex size-14 items-center justify-center rounded-[var(--radius-xl)] bg-white text-brand shadow-card [&_svg]:size-6">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <div className="mt-2 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SampleNotice({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <p className={cn("rounded-[var(--radius-sm)] border border-warning/25 bg-warning-soft px-3 py-2 text-xs font-medium text-warning", className)}>
      {children ?? "Sample information — pending business approval."}
    </p>
  );
}

/** Link-based pagination: works without JavaScript and is crawlable. */
export function Pagination({ page, pageCount, hrefFor, className }: { page: number; pageCount: number; hrefFor: (page: number) => string; className?: string }) {
  if (pageCount <= 1) return null;
  const pages: (number | "…")[] = [];
  for (let i = 1; i <= pageCount; i++) {
    if (i === 1 || i === pageCount || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const base = "inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] text-sm font-semibold transition-colors";
  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-center gap-1", className)}>
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={cn(base, "text-ink hover:bg-cloud")} aria-label="Previous page" scroll={false}>
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "text-muted/50")} aria-hidden>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(base, p === page ? "bg-brand text-white" : "text-ink hover:bg-cloud")}
            scroll={false}
          >
            {p}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className={cn(base, "text-ink hover:bg-cloud")} aria-label="Next page" scroll={false}>
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "text-muted/50")} aria-hidden>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-[var(--radius-lg)] border border-line bg-white shadow-card", className)} {...props} />;
}

export function SectionHeading({ eyebrow, title, description, action, className, align = "left" }: { eyebrow?: string; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; align?: "left" | "center" }) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", align === "center" && "items-center text-center sm:flex-col sm:items-center", className)}>
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className="eyebrow mb-3">{eyebrow}</p>
        )}
        <h2 className="text-h2">{title}</h2>
        {description && <p className="mt-3 text-base leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
