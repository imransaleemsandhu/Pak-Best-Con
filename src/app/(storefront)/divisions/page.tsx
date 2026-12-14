import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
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
      <PageBanner tone="night" title="The companies of the PakBestCon group" crumbs={[{ href: "/", label: "Home" }, { href: "/divisions", label: "Our companies" }]} intro="Seven businesses with their own specialities, brought together under one group for sourcing, trading and customer service." />
      <div className="container-wide py-12 sm:py-16">
        <ul className="grid gap-x-10 border-t border-line md:grid-cols-2">
          {divisions.map((d) => (
            <li key={d.id} className="border-b border-line">
              <Link href={`/divisions/${d.slug}`} className="group grid grid-cols-[6.5rem_1fr] items-center gap-5 py-6 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <span className="zoom-frame relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-md)] bg-tile">
                  {d.heroImage ? (
                    <Image src={d.heroImage} alt="" fill sizes="160px" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center p-2 text-center text-sm font-semibold text-muted">{d.shortName}</span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold leading-snug text-ink underline-offset-4 group-hover:underline">{d.name}</span>
                  <span className="mt-1 line-clamp-2 block text-ink-soft">{d.tagline}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span>{d._count.products > 0 ? `${d._count.products} products online` : "Enquiry-based services"}</span>
                    {d.isSampleData && <Badge tone="neutral">Profile pending</Badge>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
