import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dashboard figures (server-rendered). Stat tiles follow the dataviz stat-tile contract: label · value (proportional
 * figures) · signed delta vs a named period, coloured by direction × whether up is good, always with icon + words.
 */

export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  // Tiles joined into one bordered grid; the 1px gap shows the line colour as dividers.
  return <div className={cn("grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line sm:grid-cols-2 xl:grid-cols-4", className)}>{children}</div>;
}

export function StatTile({ label, value, delta, note, icon: Icon, href }: {
  label: string;
  value: ReactNode;
  /** Percent change vs the previous period; null → no earlier data to compare with. */
  delta?: { value: number | null; period: string; upIsGood?: boolean };
  note?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted">{label}</p>
        {Icon && (
          <span className="grid size-7 shrink-0 place-items-center rounded-[var(--radius-sm)] border border-line text-muted" aria-hidden>
            <Icon className="size-3.5" />
          </span>
        )}
      </div>
      <p className="mt-2 text-[1.75rem] font-medium leading-tight tracking-tight text-ink">{value}</p>
      {delta && <Delta {...delta} />}
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  );
  const cls = "block bg-white p-4 sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:bg-mist/60 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Delta({ value, period, upIsGood = true }: { value: number | null; period: string; upIsGood?: boolean }) {
  if (value === null) return <p className="mt-2 text-xs text-muted">No earlier data to compare with</p>;
  const flat = value === 0;
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  const words = flat ? "No change" : `${value > 0 ? "Up" : "Down"} ${Math.abs(value).toLocaleString("en-GB", { maximumFractionDigits: 1 })}%`;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      <span className={cn("inline-flex items-center gap-0.5 font-medium", good === null ? "text-ink-soft" : good ? "text-success" : "text-danger")}>
        <Icon className="size-3.5" aria-hidden />
        {words}
      </span>
      <span>vs {period}</span>
    </p>
  );
}

/** Card in the dashboard style: title + optional description and actions, hairline border, no shadow. */
export function DashCard({ title, description, actions, children, className }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-5", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

/** Ranked horizontal bars, one hue, largest first, value at the tip; a list (not colour) carries identity. */
export function RankedBars({ rows, format, empty, secondary }: {
  rows: { id: string; label: string; value: number; href?: string }[];
  format: (v: number) => string;
  empty: string;
  secondary?: (row: { id: string }) => ReactNode;
}) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="min-w-0">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="min-w-0 truncate" title={r.label}>
                {r.href ? <Link href={r.href} className="text-ink hover:text-brand hover:underline">{r.label}</Link> : r.label}
              </span>
              {secondary && <span className="shrink-0 text-xs text-muted">{secondary(r)}</span>}
            </span>
            <span className="shrink-0 font-medium tabular text-ink">{format(r.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-brand-soft" aria-hidden>
            <div className="h-2 rounded-full bg-brand" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Meter list: one row per named state, each bar against the same whole. Status rows carry an icon + words. */
export function MeterList({ rows, total, empty }: {
  rows: { id: string; label: string; value: number; tone?: "brand" | "success" | "warning" | "danger"; icon?: ComponentType<{ className?: string }>; href?: string }[];
  total: number;
  empty: string;
}) {
  if (total === 0) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  const fill = { brand: "bg-brand", success: "bg-success", warning: "bg-warning", danger: "bg-danger" } as const;
  const track = { brand: "bg-brand-soft", success: "bg-success-soft", warning: "bg-warning-soft", danger: "bg-danger-soft" } as const;
  return (
    <ul className="space-y-3">
      {rows.map(({ id, label, value, tone = "brand", icon: Icon, href }) => {
        const pct = total ? (value / total) * 100 : 0;
        const name = (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            {Icon && <Icon className="size-3.5 shrink-0 text-muted" aria-hidden />}
            <span className="truncate">{label}</span>
          </span>
        );
        return (
          <li key={id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              {href ? <Link href={href} className="min-w-0 text-ink hover:text-brand hover:underline">{name}</Link> : name}
              <span className="shrink-0 tabular">
                <span className="font-medium text-ink">{value.toLocaleString("en-PK")}</span>
                <span className="ml-1.5 text-xs text-muted">{Math.round(pct)}%</span>
              </span>
            </div>
            <div className={cn("mt-1.5 h-2 rounded-full", track[tone])} aria-hidden>
              {value > 0 && <div className={cn("h-2 rounded-full", fill[tone])} style={{ width: `${Math.max(1.5, pct)}%` }} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
