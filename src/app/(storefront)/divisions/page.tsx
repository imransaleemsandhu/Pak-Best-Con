import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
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
      <PageBanner title="Our companies" crumbs={[{ href: "/", label: "Home" }, { href: "/divisions", label: "Our companies" }]} intro={`${divisions.length} businesses with their own specialities, brought together under one group for sourcing, trading and customer service.`} />
      <div className="container-wide section-y-sm">
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18.75rem),1fr))] gap-x-[clamp(1rem,2vw,1.75rem)] gap-y-11">
          {divisions.map((d, i) => (
            <Reveal as="li" key={d.id} index={i % 3}>
              <Link href={`/divisions/${d.slug}`} className="group block text-ink hover:text-ink">
                <span className="zoom-frame relative block aspect-[4/3] overflow-hidden bg-tile">
                  {d.heroImage ? (
                    <Image src={d.heroImage} alt="" fill sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-xl font-semibold text-ink-soft">{d.shortName}</span>
                  )}
                </span>
                <span className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs uppercase tracking-[0.09375rem] text-muted">
                  <span>{d._count.products > 0 ? `${d._count.products} products online` : "Enquiry-based services"}</span>
                  {d.isSampleData && <Badge tone="neutral">Profile pending</Badge>}
                </span>
                <span className="mt-1.5 block text-xl font-semibold leading-snug transition-colors group-hover:text-brand">{d.name}</span>
                <span className="mt-1.5 line-clamp-2 block text-ink-soft">{d.tagline}</span>
                <span className="link-ul mt-3 inline-block font-semibold">View company →</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </>
  );
}
