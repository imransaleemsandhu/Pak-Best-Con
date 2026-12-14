"use client";

import { Ruler } from "lucide-react";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { SampleNotice } from "@/components/ui/misc";
import { chartAudienceTitle, MEASUREMENT_INFO, SIZE_SYSTEM_LABEL, type SizeCategory, type SizeSystem } from "@/lib/sizing/catalog";
import { resolveSizeSystem } from "@/lib/sizing/chart";
import { formatRange, type MeasurementUnit } from "@/lib/sizing/units";
import { cn } from "@/lib/utils";
import type { SizingView } from "@/services/catalog/queries";

const EVENT = "pbc:size-system";
const keyFor = (category: SizeCategory) => `pbc:size-system:${category}`;

function readStored(category: SizeCategory): string | null {
  try {
    return localStorage.getItem(keyFor(category));
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/**
 * The size system to show for this product: the shopper's explicit choice for this kind of product (remembered on the
 * device, e.g. footwear separately from clothing), else a country hint, else International, else the chart's primary
 * system. The server render uses the hint only, so the first paint never depends on device storage.
 */
export function useSizeSystem(sizing: Pick<SizingView, "category" | "systems" | "primarySystem">, countryHint: string | null): [SizeSystem, (s: SizeSystem) => void] {
  const resolve = (stored: string | null) => resolveSizeSystem({ stored, country: countryHint, offered: sizing.systems, primary: sizing.primarySystem });
  const system = useSyncExternalStore(
    subscribe,
    () => resolve(readStored(sizing.category)),
    () => resolve(null),
  );
  const set = useCallback(
    (s: SizeSystem) => {
      try {
        localStorage.setItem(keyFor(sizing.category), s);
      } catch {
        /* private mode: the choice applies to this page only */
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [sizing.category],
  );
  return [system, set];
}

/** Segmented region switch (a native radio group: arrow keys and screen readers work without extra code). */
/** Spoken names for the measurement-unit switch. */
export const UNIT_LABEL: Record<string, string> = { cm: "Centimetres", in: "Inches" };

export function SizeSystemSwitch({ systems, value, onChange, name = "size-system", label = "Size system", optionLabels = SIZE_SYSTEM_LABEL }: { systems: readonly string[]; value: string; onChange: (s: string) => void; name?: string; label?: string; optionLabels?: Record<string, string> }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-full border border-line bg-mist p-0.5">
      {systems.map((s) => (
        <label
          key={s}
          title={optionLabels[s] ?? s}
          className={cn(
            "relative grid h-11 min-w-11 cursor-pointer place-items-center rounded-full px-3 font-display text-xs font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
            value === s ? "bg-white text-ink shadow-[var(--shadow-xs)]" : "text-muted hover:text-ink",
          )}
        >
          <input type="radio" name={name} value={s} checked={value === s} onChange={() => onChange(s)} className="sr-only" />
          <span aria-hidden>{s}</span>
          <span className="sr-only">{optionLabels[s] ?? s}</span>
        </label>
      ))}
    </div>
  );
}

/** Size chart for the sizes this product is made in, with measurements in cm or inches and a measuring guide. */
export function SizeChartDialog({ sizing, highlightRowId, system }: { sizing: SizingView; highlightRowId?: string | null; system: SizeSystem }) {
  const [unit, setUnit] = useState<MeasurementUnit>(system === "US" ? "in" : "cm");
  const title = `${chartAudienceTitle(sizing.category, sizing.audience)} size chart`;
  const hasMeasurements = sizing.measurementKeys.length > 0;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          <Ruler className="size-4" aria-hidden /> Size chart
        </button>
      </DialogTrigger>
      <DialogContent title={title} description={sizing.garmentType ? `${sizing.name} · ${sizing.garmentType}` : sizing.name} size="lg">
        <div className="space-y-5">
          {sizing.isSampleData && <SampleNotice>Sample chart — sizes are indicative and awaiting the manufacturer&apos;s confirmation.</SampleNotice>}
          {hasMeasurements && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">Body or product measurements per size.</p>
              <SizeSystemSwitch systems={["cm", "in"]} value={unit} onChange={(u) => setUnit(u as MeasurementUnit)} name="size-chart-unit" label="Measurement unit" optionLabels={UNIT_LABEL} />
            </div>
          )}
          <div className="max-h-[55vh] overflow-auto rounded-[var(--radius-md)] border border-line">
            <table className="w-full min-w-max text-sm tabular">
              <caption className="sr-only">{title}{hasMeasurements ? `, measurements in ${unit === "cm" ? "centimetres" : "inches"}` : ""}</caption>
              <thead className="sticky top-0 bg-mist text-left font-display text-xs uppercase tracking-[0.08em] text-muted">
                <tr>
                  {sizing.systems.map((s) => (
                    <th key={s} scope="col" className="px-4 py-3 font-semibold">
                      <abbr title={SIZE_SYSTEM_LABEL[s]} className="no-underline">{s}</abbr>
                    </th>
                  ))}
                  {sizing.measurementKeys.map((k) => (
                    <th key={k} scope="col" className="px-4 py-3 font-semibold">
                      {MEASUREMENT_INFO[k].label} <span className="normal-case tracking-normal">({unit})</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizing.rows.map((r) => (
                  <tr key={r.id} className={cn("border-t border-line", r.id === highlightRowId && "bg-brand-soft")} aria-current={r.id === highlightRowId ? "true" : undefined}>
                    {sizing.systems.map((s, i) => {
                      const Cell = i === 0 ? "th" : "td";
                      return (
                        <Cell key={s} scope={i === 0 ? "row" : undefined} className={cn("px-4 py-2.5 text-left", s === system ? "font-semibold text-ink" : "font-normal text-ink-soft")}>
                          {r.labels[s] ?? <span aria-label="not available">—</span>}
                        </Cell>
                      );
                    })}
                    {sizing.measurementKeys.map((k) => {
                      const m = r.measurements[k];
                      return (
                        <td key={k} className="px-4 py-2.5 text-ink-soft">
                          {m ? formatRange(m[0], m[1], unit) : <span aria-label="not given">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hasMeasurements && (
            <section aria-labelledby="measure-h">
              <h3 id="measure-h" className="font-display text-sm font-semibold text-ink">How to measure</h3>
              <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {sizing.measurementKeys.map((k) => (
                  <div key={k}>
                    <dt className="font-semibold text-ink">{MEASUREMENT_INFO[k].label}</dt>
                    <dd className="text-muted">{MEASUREMENT_INFO[k].guide}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-muted">Use a soft tape measure over light clothing, snug but not tight. If you are between sizes, contact us before ordering.</p>
            </section>
          )}
          {(sizing.source || sizing.notes) && (
            <p className="text-xs text-muted">
              {sizing.source && <>Source: {sizing.source} </>}
              {sizing.notes}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
