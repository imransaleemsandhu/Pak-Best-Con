import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface HeroDepartment {
  slug: string;
  name: string;
  imagePath: string | null;
}

/**
 * Homepage hero. Server-rendered, CSS-only motion (staggered rise + gentle float, disabled under reduced motion).
 * Editorial still life (AI-generated mood image, never presented as a specific product) with floating department cards
 * that use real product photography. Facts come only from verified data (division and product counts, 1979 founding of
 * IS Sandhu Surgical).
 */
export function Hero({
  eyebrow,
  title,
  subtitle,
  productCount,
  divisionCount,
  departments,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  productCount: number;
  divisionCount: number;
  departments: HeroDepartment[];
}) {
  const facts: [string, string][] = [
    [String(divisionCount), "specialist companies"],
    [`${productCount}+`, "products online"],
    ["1979", "Sialkot surgical heritage"],
  ];
  const [first, second] = departments.filter((d) => d.imagePath);

  return (
    <section className="relative isolate overflow-hidden bg-mist">
      {/* Soft brand-colour light behind the composition */}
      <span aria-hidden className="pointer-events-none absolute -left-40 -top-40 -z-10 size-[34rem] rounded-full bg-brand/10 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-48 right-[-10rem] -z-10 size-[38rem] rounded-full bg-signal/20 blur-3xl" />

      <div className="container-wide grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-16">
        <div className="lg:col-span-6 xl:col-span-6">
          {eyebrow && (
            <p className="rise inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-brand-strong shadow-[var(--shadow-xs)] backdrop-blur">
              <span className="size-1.5 rounded-full bg-signal-strong" aria-hidden />
              {eyebrow}
            </p>
          )}
          <h1 className="text-display rise mt-6 max-w-[16ch]" style={{ "--rise-index": 1 } as React.CSSProperties}>
            {title}
          </h1>
          {subtitle && (
            <p className="text-lead rise mt-6 max-w-[54ch]" style={{ "--rise-index": 2 } as React.CSSProperties}>
              {subtitle}
            </p>
          )}
          <div className="rise mt-9 flex flex-col gap-3 sm:flex-row" style={{ "--rise-index": 3 } as React.CSSProperties}>
            <Button asChild size="lg">
              <Link href="/shop">
                Shop the catalogue <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/contact">Request a quotation</Link>
            </Button>
          </div>
          <dl className="rise mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-line-strong/70 pt-6" style={{ "--rise-index": 4 } as React.CSSProperties}>
            {facts.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-1 text-xs leading-snug text-muted sm:text-sm">{label}</dt>
                <dd className="font-display text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[2rem]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative lg:col-span-6">
          <div className="rise relative mx-auto aspect-[4/5] w-full max-w-[34rem] overflow-hidden rounded-[var(--radius-2xl)] bg-cloud shadow-[var(--shadow-pop)]" style={{ "--rise-index": 1 } as React.CSSProperties}>
            <Image
              src="/images/editorial/hero-still-life.webp"
              alt="Still life of surgical scissors, a leather loafer, folded denim and a young plant in morning light"
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 1024px) 34rem, 92vw"
              className="object-cover"
            />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent" />
          </div>

          {first && (
            <Link
              href={`/shop/${first.slug}`}
              className="float-soft group absolute -left-2 bottom-10 hidden w-56 items-center gap-3 rounded-[var(--radius-lg)] border border-white/70 bg-white/90 p-2.5 pr-4 shadow-[var(--shadow-lift)] backdrop-blur sm:flex lg:-left-8"
            >
              <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-stone">
                <Image src={first.imagePath!} alt="" fill sizes="56px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-brand">Department</span>
                <span className="block truncate font-display text-sm font-semibold text-ink group-hover:text-brand">{first.name}</span>
              </span>
            </Link>
          )}
          {second && (
            <Link
              href={`/shop/${second.slug}`}
              className="float-soft group absolute -right-2 top-10 hidden w-52 items-center gap-3 rounded-[var(--radius-lg)] border border-white/70 bg-white/90 p-2.5 pr-4 shadow-[var(--shadow-lift)] backdrop-blur sm:flex lg:-right-4"
              style={{ animationDelay: "-3.5s" }}
            >
              <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-stone">
                <Image src={second.imagePath!} alt="" fill sizes="56px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-brand">Department</span>
                <span className="block truncate font-display text-sm font-semibold text-ink group-hover:text-brand">{second.name}</span>
              </span>
              <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted group-hover:text-brand" aria-hidden />
            </Link>
          )}
          <div className="absolute bottom-[-1.25rem] right-6 rotate-[-4deg] rounded-full bg-signal px-5 py-3 font-display text-sm font-semibold text-ink shadow-[var(--shadow-lift)] sm:right-10">
            Wholesale &amp; export welcome
          </div>
        </div>
      </div>
    </section>
  );
}
