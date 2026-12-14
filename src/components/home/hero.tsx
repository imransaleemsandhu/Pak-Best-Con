import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, FileText, Truck, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export interface HeroBenefit {
  icon: "wallet" | "truck" | "check" | "quote";
  title: string;
  text: string;
}

const ICONS: Record<HeroBenefit["icon"], ReactNode> = {
  wallet: <Wallet className="size-5" strokeWidth={1.75} aria-hidden />,
  truck: <Truck className="size-5" strokeWidth={1.75} aria-hidden />,
  check: <ClipboardCheck className="size-5" strokeWidth={1.75} aria-hidden />,
  quote: <FileText className="size-5" strokeWidth={1.75} aria-hidden />,
};

/**
 * Homepage hero on a night surface: admin-editable eyebrow, headline and intro (settings "hero"), one primary action
 * and one text action, with the studio still life beside it. The still life is a mood image, never shown as a product.
 */
export function Hero({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <section className="bg-night text-white">
      <div className="container-wide grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
        <div className="max-w-xl">
          {eyebrow && <p className="rise text-sm font-medium text-night-muted">{eyebrow}</p>}
          <h1 className="rise text-display mt-4 text-white!" style={{ ["--rise-index" as string]: 1 }}>
            {title}
          </h1>
          {subtitle && (
            <p className="rise mt-5 text-[1.0625rem] leading-relaxed text-night-muted" style={{ ["--rise-index" as string]: 2 }}>
              {subtitle}
            </p>
          )}
          <div className="rise mt-8 flex flex-wrap items-center gap-x-7 gap-y-4" style={{ ["--rise-index" as string]: 3 }}>
            <Button asChild variant="inverse" size="lg">
              <Link href="/shop">Shop the catalogue</Link>
            </Button>
            <Link href="/contact" className="group inline-flex min-h-11 items-center gap-2 font-semibold text-white">
              <span className="underline decoration-white/30 underline-offset-[6px] transition-colors group-hover:decoration-white">Request a quotation</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-night-raised lg:aspect-[5/4]">
          <Image src="/images/editorial/hero-still-life.webp" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}

/**
 * Service bar under the hero: the ordering facts (derived from the commerce settings by the caller — never promises
 * the store does not make), as a plain row separated by hairlines.
 */
export function ServiceBar({ items }: { items: HeroBenefit[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Ordering" className="border-b border-line">
      <ul className="container-wide grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {items.map((b, i) => (
          <li key={b.title} className={`flex items-start gap-3.5 py-5 sm:py-6 lg:px-6 lg:first:pl-0 lg:last:pr-0 ${i >= 2 ? "sm:border-t sm:border-line lg:border-t-0" : ""}`}>
            <span className="mt-0.5 shrink-0 text-ink">{ICONS[b.icon]}</span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-semibold text-ink">{b.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{b.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
