import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroStack } from "./hero-stack";

export function Hero({ eyebrow, title, subtitle, productCount, divisionCount }: { eyebrow: string; title: string; subtitle: string; productCount: number; divisionCount: number }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-mist via-white to-white">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_70%_30%,black_20%,transparent_70%)]" aria-hidden />
      <div className="pointer-events-none absolute -right-32 -top-40 size-[34rem] rounded-full bg-brand/10 blur-3xl" aria-hidden />
      <div className="container-wide relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:py-20 2xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1 text-xs font-semibold text-ink-soft shadow-xs">
              <span className="size-1.5 rounded-full bg-signal" aria-hidden />
              {eyebrow}
            </p>
          )}
          <h1 className="text-display mt-5">{title}</h1>
          {subtitle && <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">{subtitle}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/shop">
                Shop the catalogue <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/divisions">
                <Building2 /> Explore our companies
              </Link>
            </Button>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
            {[
              [String(divisionCount), "group companies"],
              [String(productCount), "catalogue lines online"],
              ["1979", "IS Sandhu est."],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-2xl font-bold text-ink sm:text-3xl">{value}</dd>
                <dd className="mt-0.5 text-xs text-muted sm:text-sm">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <HeroStack />
      </div>
      {/* Department strip */}
      <div className="container-wide relative pb-10">
        <ul className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {[
            { href: "/shop/chemicals", label: "Chemicals", img: "/images/chemicals/indole-butyric-acid.webp" },
            { href: "/shop/padel", label: "Padel", img: "/images/padel/racket-lime-with-cover.webp" },
            { href: "/shop/shoes", label: "Shoes", img: "/images/footwear/tassel-loafer-black.webp" },
            { href: "/shop/surgical-instruments", label: "Surgical", img: "/images/surgical/mayo-hegar-needle-holder.webp" },
            { href: "/shop/denim", label: "Denim", img: "/images/garments/denim-wash-range.webp" },
            { href: "/shop/sports-equipment", label: "Sports", img: "/images/sports/boxing-set-gold-white.webp" },
          ].map((d) => (
            <li key={d.href}>
              <Link href={d.href} className="group flex items-center gap-2.5 rounded-[var(--radius-md)] border border-line bg-white p-2 shadow-xs transition-[border-color,box-shadow] hover:border-brand/40 hover:shadow-card sm:gap-3 sm:p-2.5">
                <span className="relative size-9 shrink-0 overflow-hidden rounded-[8px] bg-mist sm:size-11">
                  <Image src={d.img} alt="" fill sizes="44px" className="object-cover" />
                </span>
                <span className="truncate text-[0.8125rem] font-semibold text-ink group-hover:text-brand sm:text-sm">{d.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
