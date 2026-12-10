import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Homepage hero. Server-rendered with no client JavaScript: an editorial split with the owner's photo and real product
 * photography (asymmetric set, captioned like a catalogue) and facts taken only from verified sources.
 */
export function Hero({ eyebrow, title, subtitle, productCount, divisionCount }: { eyebrow: string; title: string; subtitle: string; productCount: number; divisionCount: number }) {
  const facts: [string, string][] = [
    [String(divisionCount), "companies in the group"],
    [String(productCount), "products listed online"],
    ["1979", "IS Sandhu Surgical, Sialkot"],
  ];
  return (
    <section className="border-b border-line bg-white">
      <div className="container-wide grid gap-10 pb-12 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-12 lg:pb-16 lg:pt-16">
        <div className="flex flex-col lg:col-span-6">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="text-display mt-4 max-w-[17ch]">{title}</h1>
          {subtitle && <p className="mt-6 max-w-[58ch] text-[1.0625rem] leading-relaxed text-ink-soft">{subtitle}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/shop">
                Browse the catalogue <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/#enquire">Request a quotation</Link>
            </Button>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6 lg:mt-14">
            {facts.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-1 text-xs leading-snug text-muted sm:text-sm">{label}</dt>
                <dd className="font-mono text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid grid-cols-5 gap-3 sm:gap-4 lg:col-span-6">
          <figure className="col-span-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] bg-ink">
              {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
              <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill priority sizes="(min-width: 1024px) 30vw, 60vw" className="object-cover object-[50%_30%]" />
            </div>
            <figcaption className="mt-2 font-mono text-xs text-muted">Pak Bestcon Chemicals</figcaption>
          </figure>
          <div className="col-span-2 flex flex-col gap-3 pt-10 sm:gap-4 sm:pt-16">
            <figure>
              <div className="relative aspect-square overflow-hidden rounded-[var(--radius-lg)] bg-ink">
                <Image src="/images/footwear/tassel-loafer-black.webp" alt="Black leather tassel loafers on shoe trees" fill sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
              </div>
              <figcaption className="mt-2 font-mono text-xs text-muted">Leather footwear</figcaption>
            </figure>
            <figure>
              <div className="relative aspect-square overflow-hidden rounded-[var(--radius-lg)] bg-white ring-1 ring-line">
                <Image src="/images/surgical/general-instruments.webp" alt="General surgical instruments from the IS Sandhu catalogue" fill sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
              </div>
              <figcaption className="mt-2 font-mono text-xs text-muted">Surgical instruments</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
