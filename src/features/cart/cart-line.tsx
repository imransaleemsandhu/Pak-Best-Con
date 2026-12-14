"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { QuantityInput } from "@/components/ui/quantity-input";
import { Select } from "@/components/ui/select";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CartLineView } from "@/services/cart";
import { useCart } from "./cart-context";

export function CartLine({ line, compact }: { line: CartLineView; compact?: boolean }) {
  const { setQuantity, changeVariant, remove, busyIds } = useCart();
  const busy = busyIds.has(line.id);
  const max = line.availableQuantity === null ? 999 : Math.max(1, Math.min(999, line.availableQuantity));
  return (
    <li className={cn("relative flex gap-4 py-5 transition-opacity", busy && "opacity-60")} aria-busy={busy}>
      <Link href={`/product/${line.productSlug}`} className={cn("relative shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-line bg-mist", compact ? "size-20" : "size-24 sm:size-28")}>
        {line.imageUrl ? <Image src={line.imageUrl} alt={line.imageAlt} fill sizes="112px" className="object-contain p-1.5" /> : <span className="flex size-full items-center justify-center text-xs text-muted">No image</span>}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/product/${line.productSlug}`} className="line-clamp-2 font-semibold leading-snug text-ink hover:text-brand">
              {line.productName}
            </Link>
            <p className="mt-0.5 text-xs text-muted">SKU {line.sku}</p>
          </div>
          <p className="shrink-0 text-right font-semibold text-ink tabular">{line.unitPriceMinor === null ? "On request" : formatPrice(line.lineTotalMinor)}</p>
        </div>
        {line.variants.length > 1 ? (
          <Select
            size="sm"
            aria-label={`Option for ${line.productName}`}
            value={line.variantId}
            onValueChange={(v) => void changeVariant(line.id, v)}
            options={line.variants.map((v) => ({ value: v.id, label: v.available || v.id === line.variantId ? v.label : `${v.label} — out of stock`, disabled: !v.available && v.id !== line.variantId }))}
            disabled={busy}
            className="max-w-72"
          />
        ) : (
          !line.size && line.variantLabel !== "Standard" && <p className="text-sm text-ink-soft">{line.variantLabel}</p>
        )}
        {line.size && (
          <p className="text-sm text-ink-soft">
            Size <span className="font-semibold text-ink">{line.size.selected}</span>
            {line.size.equivalents && <span className="text-muted"> · equivalent {line.size.equivalents}</span>}
          </p>
        )}
        {line.issue === "UNAVAILABLE" && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-danger">
            <AlertTriangle className="size-3.5" /> No longer available — please remove it to check out.
          </p>
        )}
        {line.issue === "INSUFFICIENT_STOCK" && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-warning">
            <AlertTriangle className="size-3.5" /> Only {line.availableQuantity} available — please reduce the quantity.
          </p>
        )}
        {line.issue === "PRICE_ON_REQUEST" && <p className="text-xs font-medium text-brand-strong">Priced on request — check out with “Request a quotation”.</p>}
        <div className="mt-auto flex items-center justify-between gap-3">
          <QuantityInput size="sm" value={line.quantity} max={max} disabled={busy || line.issue === "UNAVAILABLE"} onChange={(q) => void setQuantity(line.id, q)} label={`Quantity for ${line.productName}`} />
          <button
            type="button"
            onClick={() => void remove(line.id, line.productName)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-muted hover:bg-danger-soft hover:text-danger"
            aria-label={`Remove ${line.productName} from cart`}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      </div>
    </li>
  );
}
