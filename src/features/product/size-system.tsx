"use client";

import { Ruler } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { convertShoeSize, euLastLengthCm, SHOE_SYSTEMS, type ShoeSystem } from "@/lib/sizing";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "pbc:shoe-size-system";
const EVENT = "pbc:shoe-size-system";

function read(): ShoeSystem {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return (SHOE_SYSTEMS as readonly string[]).includes(v ?? "") ? (v as ShoeSystem) : "EU";
  } catch {
    return "EU";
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

/** The shopper's preferred footwear size system, remembered on this device (EU on the server and first paint). */
export function useShoeSizeSystem(): [ShoeSystem, (s: ShoeSystem) => void] {
  const system = useSyncExternalStore(subscribe, read, () => "EU" as ShoeSystem);
  const set = useCallback((s: ShoeSystem) => {
    try {
      localStorage.setItem(STORAGE_KEY, s);
    } catch {
      /* private mode: the choice simply is not remembered */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [system, set];
}

/** Segmented EU / UK / US switch (a radio group, so arrow keys and screen readers work natively). */
export function ShoeSystemSwitch({ value, onChange }: { value: ShoeSystem; onChange: (s: ShoeSystem) => void }) {
  return (
    <div role="radiogroup" aria-label="Size system" className="inline-flex rounded-full border border-line bg-mist p-0.5">
      {SHOE_SYSTEMS.map((s) => (
        <label
          key={s}
          className={cn(
            "relative grid h-9 min-w-11 cursor-pointer place-items-center rounded-full px-3 font-display text-xs font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
            value === s ? "bg-white text-ink shadow-[var(--shadow-xs)]" : "text-muted hover:text-ink",
          )}
        >
          <input type="radio" name="shoe-size-system" value={s} checked={value === s} onChange={() => onChange(s)} className="sr-only" />
          {s}
        </label>
      ))}
    </div>
  );
}

/** Conversion table for the sizes this product is made in. */
export function ShoeSizeGuide({ sizes }: { sizes: number[] }) {
  const sorted = [...sizes].sort((a, b) => a - b);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          <Ruler className="size-4" aria-hidden /> Size guide
        </button>
      </DialogTrigger>
      <DialogContent title="Footwear size guide" description="Adult men's sizing. Stock is held in EU sizes; UK and US sizes are converted." size="md">
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-line">
          <table className="w-full text-sm tabular">
            <caption className="sr-only">EU, UK and US men&apos;s shoe size conversion</caption>
            <thead className="bg-mist text-left font-display text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                {SHOE_SYSTEMS.map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 font-semibold">
                    {s === "US" ? "US men's" : s}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 font-semibold">Last length</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((eu) => (
                <tr key={eu} className="border-t border-line">
                  {SHOE_SYSTEMS.map((s) => (
                    <td key={s} className={cn("px-4 py-2.5", s === "EU" ? "font-semibold text-ink" : "text-ink-soft")}>
                      {convertShoeSize(eu, s)}
                    </td>
                  ))}
                  <td className="px-4 py-2.5 text-ink-soft">{euLastLengthCm(eu).toFixed(1)} cm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted">
          Conversions follow the EU (Paris point) and UK/US (barleycorn) sizing definitions, rounded to the nearest half size. Brands and shoe lasts can differ by up to half a size — if you are
          between sizes, ask us before ordering. Last length is the length of the shoe form, about 1.5–2 cm longer than the foot.
        </p>
      </DialogContent>
    </Dialog>
  );
}
