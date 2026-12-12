import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface HeroDepartment {
  slug: string;
  name: string;
}

/** Sets the last two words of the (admin-editable) headline in the serif accent face. */
function AccentedTitle({ title }: { title: string }) {
  const words = title.trim().split(/\s+/);
  if (words.length < 5) return <>{title}</>;
  const tail = words.slice(-2).join(" ");
  return (
    <>
      {words.slice(0, -2).join(" ")} <span className="serif-accent text-brand-strong">{tail}</span>
    </>
  );
}

/**
 * Homepage hero: asymmetric editorial composition. Copy and department index on the left (7 columns), a tall
 * captioned still life on the right (5 columns). Server-rendered; the only motion is a short staggered rise on load,
 * removed under reduced motion. The still life is an AI-generated mood image and is never presented as a product.
 */
export function Hero({ eyebrow, title, subtitle, departments }: { eyebrow: string; title: string; subtitle: string; departments: HeroDepartment[] }) {
  return (
    <section className="relative border-b border-line bg-[linear-gradient(180deg,#ffffff_55%,var(--color-brand-soft))]">
      <div className="container-wide grid gap-10 pb-14 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-8 lg:pb-20 lg:pt-20">
        <div className="flex flex-col lg:col-span-7 lg:pr-8">
          {eyebrow && (
            <p className="eyebrow rise text-muted!">
              {eyebrow}
            </p>
          )}
          <h1
            className="rise mt-6 max-w-[18ch] font-display text-[clamp(2.5rem,1.35rem+3.9vw,4.75rem)] font-semibold leading-[1] tracking-[-0.045em] text-ink"
            style={{ "--rise-index": 1 } as React.CSSProperties}
          >
            <AccentedTitle title={title} />
          </h1>
          {subtitle && (
            <p className="text-lead rise mt-7 max-w-[50ch]" style={{ "--rise-index": 2 } as React.CSSProperties}>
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

          {departments.length > 0 && (
            <nav aria-label="Departments" className="rise mt-auto pt-12" style={{ "--rise-index": 4 } as React.CSSProperties}>
              <p className="eyebrow text-muted!">Departments</p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
                {departments.map((d) => (
                  <li key={d.slug}>
                    <Link href={`/shop/${d.slug}`} className="inline-block py-1.5 font-medium text-ink underline decoration-line-strong decoration-1 underline-offset-[6px] transition-colors hover:text-brand hover:decoration-brand">
                      {d.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <figure className="rise lg:col-span-5" style={{ "--rise-index": 1 } as React.CSSProperties}>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[32rem] overflow-hidden rounded-[var(--radius-xl)] bg-cloud lg:ml-auto lg:mr-0">
            <Image
              src="/images/editorial/hero-still-life.webp"
              alt="Studio still life: a leather loafer, steel scissors, folded denim and a plant cutting"
              fill
              priority
              sizes="(min-width: 1024px) 34vw, 92vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mx-auto mt-3 flex max-w-[32rem] justify-between gap-4 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted lg:ml-auto lg:mr-0">
            <span>Footwear · Instruments · Denim · Agriculture</span>
            <span className="hidden sm:inline">Studio</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
