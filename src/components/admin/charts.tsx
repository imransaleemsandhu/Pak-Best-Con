"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dashboard charts — hand-built SVG/HTML (no chart dependency), following the dataviz method:
 * one series per chart in the brand blue (validated), 2px lines, 10% area wash, columns ≤ 24px with a 4px rounded
 * data-end, hairline solid grid, crosshair + tooltip on hover AND keyboard focus, and a table view for every chart.
 * Text always uses text tokens, never the series colour. No animation (reduced motion is the default here).
 */

export interface SeriesPoint {
  /** ISO day (YYYY-MM-DD). */
  x: string;
  y: number;
}

const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

/** Clean ticks: 0 and up to 4 steps of 1/2/2.5/5 × 10ⁿ. */
export function niceTicks(max: number, count = 4, minStep = 0): number[] {
  if (max <= 0) return [0, Math.max(1, minStep)];
  const raw = Math.max(max / count, minStep);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.0001; v += step) ticks.push(Math.round(v * 1000) / 1000);
  if (ticks[ticks.length - 1]! < max) ticks.push(ticks[ticks.length - 1]! + step);
  return ticks;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e!.contentRect.width)));
    ro.observe(el);
    setWidth(Math.floor(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

interface TimeChartProps {
  data: SeriesPoint[];
  /** Series name, used in the accessible label, tooltip and table. */
  name: string;
  format: (v: number) => string;
  /** Compact axis format (e.g. Rs 12K). */
  formatAxis?: (v: number) => string;
  kind: "area" | "columns";
  height?: number;
  /** Whole-number axis (counts): ticks never step below 1. */
  integer?: boolean;
  /** Shown instead of a flat line when every value is zero. */
  empty?: string;
}

/** Single-series time chart: area (crosshair) or columns (per-mark hit target). */
export function TimeChart({ data, name, format, formatAxis = format, kind, height = 220, integer = false, empty = "Nothing recorded in this period." }: TimeChartProps) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const tableId = useId();
  const max = Math.max(0, ...data.map((d) => d.y));
  const ticks = niceTicks(max, 4, integer ? 1 : 0);
  const top = ticks[ticks.length - 1]!;
  const AXIS_W = 56;
  const PAD_B = 24;
  const plotW = Math.max(0, width - AXIS_W);
  const plotH = height - PAD_B;
  const n = data.length;
  const band = n ? plotW / n : 0;
  const xAt = (i: number) => AXIS_W + band * i + band / 2;
  const yAt = (v: number) => (top === 0 ? plotH : plotH - (v / top) * plotH);
  const total = data.reduce((s, d) => s + d.y, 0);
  const peak = data.reduce((best, d, i) => (d.y > (data[best]?.y ?? -1) ? i : best), 0);

  // x labels: about one per 70px, always first and last.
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 70))));
  const xLabels = data.map((d, i) => (i % every === 0 || i === n - 1 ? i : -1)).filter((i) => i >= 0);
  if (xLabels.length > 1 && xLabels[xLabels.length - 1]! - xLabels[xLabels.length - 2]! < every / 2) xLabels.splice(xLabels.length - 2, 1);

  const onKey = (e: KeyboardEvent) => {
    if (!n) return;
    const cur = active ?? (e.key === "ArrowLeft" || e.key === "End" ? n : -1);
    const next = e.key === "ArrowRight" ? Math.min(n - 1, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next !== null) {
      e.preventDefault();
      setActive(next);
    } else if (e.key === "Escape") setActive(null);
  };

  const line = data.map((d, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)},${yAt(d.y).toFixed(1)}`).join(" ");
  const area = n ? `${line} L${xAt(n - 1).toFixed(1)},${plotH} L${xAt(0).toFixed(1)},${plotH} Z` : "";
  const colW = Math.min(24, Math.max(2, band - 2)); // ≤ 24px; ≥ 2px surface gap between neighbours
  const cur = active !== null ? data[active] : null;

  return (
    <figure className="m-0">
      {max === 0 && (
        <div className="grid place-items-center rounded-[var(--radius-md)] border border-dashed border-line-strong text-sm text-muted" style={{ height }}>
          {empty}
        </div>
      )}
      <div ref={wrap} className={cn("relative w-full select-none", max === 0 && "hidden")} style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="application"
            aria-roledescription="chart"
            aria-label={`${name}, ${n} days, total ${format(total)}${max > 0 ? `, highest ${format(max)} on ${fmtDay(data[peak]!.x)}` : ""}. Use the left and right arrow keys to read each day.`}
            aria-describedby={tableId}
            tabIndex={0}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            onPointerMove={(e) => {
              const x = e.clientX - e.currentTarget.getBoundingClientRect().left - AXIS_W;
              if (x < 0 || !band) return setActive(null);
              setActive(Math.min(n - 1, Math.max(0, Math.floor(x / band))));
            }}
            className="block overflow-visible rounded-[var(--radius-sm)] outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={AXIS_W} x2={width} y1={yAt(t)} y2={yAt(t)} className="stroke-line" strokeWidth={1} shapeRendering="crispEdges" />
                <text x={AXIS_W - 8} y={yAt(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[0.6875rem] tabular">
                  {formatAxis(t)}
                </text>
              </g>
            ))}
            {xLabels.map((i) => (
              <text key={i} x={xAt(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted text-[0.6875rem]" dx={i === 0 ? -band / 2 : i === n - 1 ? band / 2 : 0}>
                {fmtDay(data[i]!.x)}
              </text>
            ))}
            {kind === "area" ? (
              <>
                <path d={area} className="fill-brand/10" />
                <path d={line} fill="none" className="stroke-brand" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {active !== null && cur && (
                  <>
                    <line x1={xAt(active)} x2={xAt(active)} y1={0} y2={plotH} className="stroke-line-strong" strokeWidth={1} />
                    <circle cx={xAt(active)} cy={yAt(cur.y)} r={4.5} className="fill-brand stroke-white" strokeWidth={2} />
                  </>
                )}
              </>
            ) : (
              data.map((d, i) => {
                const h = plotH - yAt(d.y);
                const x = xAt(i) - colW / 2;
                const r = Math.min(4, colW / 2, h);
                const y = yAt(d.y);
                return h > 0 ? (
                  <path
                    key={d.x}
                    d={`M${x},${plotH} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + colW - r},${y} Q${x + colW},${y} ${x + colW},${y + r} L${x + colW},${plotH} Z`}
                    className={cn("fill-brand transition-opacity", active !== null && active !== i && "opacity-45")}
                  />
                ) : null;
              })
            )}
          </svg>
        )}
        {cur && active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-[var(--radius-md)] border border-line bg-white px-3 py-2 text-xs shadow-[var(--shadow-card)]"
            style={{ left: Math.min(Math.max(0, xAt(active) - 72), width - 150) }}
          >
            <p className="text-muted">{fmtDay(cur.x, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
            <p className="mt-1 flex items-center gap-2">
              <span className="h-0.5 w-3 rounded-full bg-brand" aria-hidden />
              <span className="font-semibold text-ink tabular">{format(cur.y)}</span>
              <span className="text-muted">{name}</span>
            </p>
          </div>
        )}
      </div>
      <TableView id={tableId} caption={name} headers={["Day", name]} rows={data.map((d) => [fmtDay(d.x, { weekday: "short", day: "numeric", month: "short" }), format(d.y)])} />
    </figure>
  );
}

/** Collapsible accessible table for a chart's data ("Show as table"). */
export function TableView({ id, caption, headers, rows }: { id?: string; caption: string; headers: string[]; rows: ReactNode[][] }) {
  return (
    <details className="group mt-3 text-sm">
      <summary className="inline-flex min-h-8 cursor-pointer items-center rounded-[var(--radius-sm)] text-xs font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand">
        <span className="group-open:hidden">Show as table</span>
        <span className="hidden group-open:inline">Hide table</span>
      </summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-[var(--radius-md)] border border-line">
        <table id={id} className="w-full text-left text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-mist text-muted">
            <tr>
              {headers.map((h, i) => (
                <th key={h} scope="col" className={cn("px-3 py-2 font-medium", i > 0 && "text-right")}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={cn("px-3 py-1.5", j > 0 && "text-right tabular")}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
