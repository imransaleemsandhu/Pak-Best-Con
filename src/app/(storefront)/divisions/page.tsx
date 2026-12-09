import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/misc";
import { getDivisions } from "@/services/catalog/queries";

export const metadata: Metadata = {
  title: "Our companies",
  description: "The seven companies of the PakBestCon group: surgical instruments, chemicals and trading, agricultural chemicals, denim, leather footwear and garments, and business consulting.",
  alternates: { canonical: "/divisions" },
};

export default async function DivisionsPage() {
  const divisions = await getDivisions();
  return (
    <>
      <section className="border-b border-line bg-mist">
        <div className="container-wide py-10 sm:py-14">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/divisions", label: "Our companies" }]} />
          <h1 className="text-h1 mt-4 max-w-3xl">The companies of the PakBestCon group</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">Seven businesses with their own specialities, brought together under one group for sourcing, trading and customer service.</p>
        </div>
      </section>
      <div className="container-wide py-14">
        <ul className="grid gap-6 md:grid-cols-2">
          {divisions.map((d, i) => (
            <Reveal as="li" key={d.id} index={i % 2}>
              <Link href={`/divisions/${d.slug}`} className="group lift grid h-full overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white sm:grid-cols-[14rem_1fr]">
                <span className="relative block aspect-[16/9] bg-mist sm:aspect-auto">
                  {d.heroImage ? (
                    <Image src={d.heroImage} alt="" fill sizes="(min-width: 640px) 224px, 100vw" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center bg-stone">
                      <span className="font-display text-2xl font-semibold" style={{ color: d.accentColor }}>
                        {d.shortName}
                      </span>
                    </span>
                  )}
                </span>
                <span className="flex flex-col p-6">
                  <span className="h-1 w-10 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                  <span className="mt-4 font-display text-xl font-semibold text-ink group-hover:text-brand">{d.name}</span>
                  <span className="mt-2 text-sm text-ink-soft">{d.tagline}</span>
                  <span className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <span className="text-xs font-semibold text-muted">{d._count.products > 0 ? `${d._count.products} products online` : "Enquiry-based services"}</span>
                    {d.isSampleData ? <Badge tone="signal">Profile pending</Badge> : <ArrowRight className="size-5 text-ink transition-transform group-hover:translate-x-1" aria-hidden />}
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </>
  );
}
