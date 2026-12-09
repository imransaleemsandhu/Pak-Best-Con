"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/money";

interface Point {
  day: string;
  revenueMinor: number;
  orders: number;
}

const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-PK", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Single-series bar chart (paid revenue per day, last 30 days). One axis only; order counts appear in the
 * per-bar tooltip and table view instead of a second scale. Bars: 4px rounded data-end on the baseline, 2px gaps.
 */
export function RevenueChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.revenueMinor), 0);
  const H = 160;
  const nice = max === 0 ? 1 : max;
  const current = active !== null ? data[active] : null;

  return (
    <figure className="m-0">
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-line" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line/70" aria-hidden />
        <div className="flex items-end gap-[2px]" style={{ height: H }} role="img" aria-label={`Paid revenue per day for the last ${data.length} days. Highest day ${formatPrice(max)}.`} onMouseLeave={() => setActive(null)}>
          {data.map((d, i) => {
            const h = d.revenueMinor === 0 ? 0 : Math.max(3, Math.round((d.revenueMinor / nice) * H));
            return (
              <button
                key={d.day}
                type="button"
                className="group relative flex h-full flex-1 items-end focus-visible:outline-none"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                aria-label={`${fmtDay(d.day)}: ${formatPrice(d.revenueMinor)} paid, ${d.orders} order${d.orders === 1 ? "" : "s"} placed`}
              >
                <span
                  className={`block w-full rounded-t-[4px] transition-opacity ${d.revenueMinor === 0 ? "h-px bg-line-strong" : "bg-[#1f4fe0]"} ${active !== null && active !== i ? "opacity-45" : ""} group-focus-visible:ring-2 group-focus-visible:ring-ink`}
                  style={d.revenueMinor === 0 ? undefined : { height: h }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 h-px bg-line-strong" aria-hidden />
        {max === 0 && <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-sm text-muted">No payments recorded in this period yet.</p>}
        {current && (
          <div className="pointer-events-none absolute -top-2 right-0 rounded-[var(--radius-sm)] border border-line bg-white px-3 py-2 text-xs shadow-pop" role="status">
            <p className="font-semibold text-ink">{fmtDay(current.day)}</p>
            <p className="text-ink-soft tabular">Paid: {formatPrice(current.revenueMinor)}</p>
            <p className="text-ink-soft tabular">Orders placed: {current.orders}</p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted tabular">
        <span>{data[0] && fmtDay(data[0].day)}</span>
        <span>Peak {formatPrice(max)}</span>
        <span>{data.at(-1) && fmtDay(data.at(-1)!.day)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-brand">Show as table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto rounded-[var(--radius-sm)] border border-line">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-mist text-left text-muted">
              <tr>
                <th className="px-3 py-1.5 font-semibold">Day</th>
                <th className="px-3 py-1.5 text-right font-semibold">Paid revenue</th>
                <th className="px-3 py-1.5 text-right font-semibold">Orders placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...data].reverse().map((d) => (
                <tr key={d.day}>
                  <td className="px-3 py-1.5">{fmtDay(d.day)}</td>
                  <td className="px-3 py-1.5 text-right tabular">{formatPrice(d.revenueMinor)}</td>
                  <td className="px-3 py-1.5 text-right tabular">{d.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
