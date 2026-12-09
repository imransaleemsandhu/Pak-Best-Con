import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Boxes, Globe2, Handshake, Factory, MessageSquareText, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { Reveal } from "@/components/motion/reveal";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/misc";
import { SITE } from "@/config/site";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { countActiveProducts, getCategoryTree, getDivisions, getFeaturedProducts, listProducts } from "@/services/catalog/queries";
import { getSettings } from "@/services/settings";

export const revalidate = 300;

export default async function HomePage() {
  const [settings, divisions, tree, featured, inStock, productCount] = await Promise.all([
    getSettings(),
    getDivisions(),
    getCategoryTree(),
    getFeaturedProducts(8),
    listProducts({ sort: "newest", pageSize: 4, inStockOnly: true }),
    countActiveProducts(),
  ]);
  const departments = tree.roots;
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: process.env.APP_URL ?? "http://localhost:3100",
    logo: `${process.env.APP_URL ?? "http://localhost:3100"}${SITE.symbol}`,
    email: settings.contact.email || undefined,
    subOrganization: divisions.map((d) => ({ "@type": "Organization", name: d.name })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c") }} />
      <Hero eyebrow={settings.hero.eyebrow} title={settings.hero.title} subtitle={settings.hero.subtitle} productCount={productCount} divisionCount={divisions.length} />

      {/* Corporate introduction */}
      <section className="container-page py-20 sm:py-24">
        <Reveal className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-3">The PakBestCon group</p>
            <h2 className="text-h2">One group. Seven specialist companies. A single point of contact.</h2>
          </div>
          <div className="space-y-4 text-base leading-relaxed text-ink-soft">
            <p>
              PakBestCon brings together manufacturers and traders from Lahore and Sialkot — surgical instruments, agricultural and technical chemicals, padel and boxing equipment, leather footwear and
              garments, and denim. Buyers deal with one group for products that would otherwise need several suppliers.
            </p>
            <p>Every enquiry is handled by the company that makes or supplies the product, with PakBestCon coordinating quotations, orders and delivery.</p>
            <Link href="/about" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
              About the group <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Divisions */}
      <section className="border-y border-line bg-mist py-20 sm:py-24" aria-labelledby="divisions-heading">
        <div className="container-wide">
          <SectionHeading
            eyebrow="Our companies"
            title={<span id="divisions-heading">Businesses of the PakBestCon group</span>}
            description="Each company keeps its own speciality and identity, backed by the group's sourcing, logistics and customer service."
            action={
              <Button asChild variant="secondary">
                <Link href="/divisions">
                  All companies <ArrowRight />
                </Link>
              </Button>
            }
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {divisions.map((d, i) => (
              <Reveal as="li" key={d.id} index={i % 4} className={i === 0 ? "sm:col-span-2 lg:row-span-2" : ""}>
                <Link href={`/divisions/${d.slug}`} className="group lift relative flex h-full min-h-56 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
                  {d.heroImage ? (
                    <div className={`relative overflow-hidden bg-mist ${i === 0 ? "aspect-[16/9] lg:aspect-auto lg:flex-1" : "aspect-[16/8]"}`}>
                      <Image src={d.heroImage} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
                    </div>
                  ) : (
                    <div className="relative aspect-[16/8] overflow-hidden bg-mist">
                      <div className="absolute inset-0 bg-grid" aria-hidden />
                      <div className="absolute -right-10 -top-10 size-40 rounded-full opacity-25 blur-2xl" style={{ background: d.accentColor }} aria-hidden />
                      <span className="absolute bottom-4 left-5 font-display text-3xl font-bold" style={{ color: d.accentColor }}>
                        {d.shortName}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col gap-1.5 p-5">
                    <span className="h-1 w-10 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-ink group-hover:text-brand">{d.name}</h3>
                    <p className="line-clamp-2 text-sm text-muted">{d.tagline}</p>
                    <p className="mt-auto pt-3 text-xs font-semibold text-ink-soft">
                      {d._count.products > 0 ? `${d._count.products} products` : "Services & enquiries"}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Departments */}
      <section className="container-wide py-20 sm:py-24" aria-labelledby="departments-heading">
        <SectionHeading eyebrow="Shop by department" title={<span id="departments-heading">Find what your business needs</span>} />
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {departments.slice(0, 8).map((c, i) => (
            <Reveal as="li" key={c.id} index={i % 4}>
              <Link href={`/shop/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] bg-ink">
                {c.imagePath && <Image src={c.imagePath} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.05] motion-reduce:transition-none" />}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" aria-hidden />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                  <h3 className="font-display text-lg font-semibold text-white sm:text-xl">{c.name}</h3>
                  <p className="mt-1 line-clamp-2 hidden text-sm text-white/75 sm:block">{c.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-white">
                    Shop now <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="container-wide pb-20 sm:pb-24" aria-labelledby="featured-heading">
          <SectionHeading
            eyebrow="Featured"
            title={<span id="featured-heading">Featured products</span>}
            action={
              <Button asChild variant="secondary">
                <Link href="/shop">
                  View all products <ArrowRight />
                </Link>
              </Button>
            }
          />
          <Reveal className="mt-10">
            <ProductGrid products={featured} />
          </Reveal>
        </section>
      )}

      {/* Why choose */}
      <section className="relative overflow-hidden bg-ink py-20 text-white sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" aria-hidden />
        <div className="container-wide relative">
          <div className="max-w-2xl">
            <p className="eyebrow mb-3 text-brand-light">Why PakBestCon</p>
            <h2 className="text-h2 text-white">Built for buyers who need dependable supply</h2>
          </div>
          <ul className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Factory, title: "Manufacturing companies", text: "Several group companies make their own products — surgical instruments, leather footwear and garments, and denim." },
              { icon: Boxes, title: "Multi-category sourcing", text: "Chemicals, sports goods, footwear and instruments through one relationship and one order." },
              { icon: Handshake, title: "Bulk & custom orders", text: "Quotations for volume, private-label and made-to-order requirements." },
              { icon: MessageSquareText, title: "Direct communication", text: "Speak with the team responsible for your product — by phone, e-mail or WhatsApp." },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="bg-ink p-6 sm:p-8">
                <Icon className="size-6 text-brand-light" aria-hidden />
                <h3 className="mt-5 font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Capabilities */}
      <section className="container-wide py-20 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow mb-3">Capabilities</p>
            <h2 className="text-h2">From a single item to container loads</h2>
            <ul className="mt-8 space-y-5">
              {[
                { icon: PackageCheck, title: "Retail & trade orders", text: "Order online with cash on delivery or bank transfer, or request a quotation." },
                { icon: Truck, title: "Delivery within Pakistan", text: "Delivery charges are shown before you order; freight for bulk consignments is quoted separately." },
                { icon: Globe2, title: "Export enquiries welcome", text: "Send us your requirements for surgical, leather, denim and sports products and we will respond with a quotation." },
                { icon: ShieldCheck, title: "Secure ordering", text: "Your order, address and account details are protected and visible only to you and our team." },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold text-ink">{title}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="grid grid-cols-2 gap-4">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-mist">
              <Image src="/images/surgical/general-instruments.webp" alt="IS Sandhu surgical instruments" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="mt-10 grid gap-4">
              <div className="relative aspect-square overflow-hidden rounded-[var(--radius-lg)] border border-line bg-mist">
                <Image src="/images/garments/denim-wash-range.webp" alt="Denim wash range" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-mist">
                <Image src="/images/chemicals/pgr-bottle-range.webp" alt="Plant growth regulator bottle range" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* In stock now */}
      {inStock.items.length > 0 && (
        <section className="container-wide pb-20 sm:pb-24" aria-labelledby="instock-heading">
          <SectionHeading eyebrow="Ready to ship" title={<span id="instock-heading">In stock now</span>} />
          <Reveal className="mt-10">
            <ProductGrid products={inStock.items} />
          </Reveal>
        </section>
      )}

      {/* Trust */}
      <section className="border-y border-line bg-mist py-16">
        <div className="container-wide grid gap-8 md:grid-cols-3">
          {[
            { title: "Since 1979", text: "IS Sandhu Surgical has manufactured surgical instruments in Sialkot since 1979." },
            { title: "Real catalogue", text: "Product photos and prices come from our own catalogues and price lists. Illustrative items are clearly labelled." },
            { title: "Transparent ordering", text: "Orders are confirmed by our team before dispatch. No hidden charges — delivery is shown before you order." },
          ].map((t) => (
            <div key={t.title} className="flex gap-4">
              <BadgeCheck className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <div>
                <h3 className="font-semibold text-ink">{t.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="container-wide py-20 sm:py-24" id="enquire">
        <div className="grid gap-10 rounded-[var(--radius-xl)] border border-line bg-white p-6 shadow-card sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
          <div>
            <p className="eyebrow mb-3">Enquiries & quotations</p>
            <h2 className="text-h2">Tell us what you need</h2>
            <p className="mt-4 text-ink-soft">Send product requirements, quantities or questions. The right company in the group will reply.</p>
            <ul className="mt-6 space-y-2 text-sm text-ink-soft">
              {settings.contact.phones.map((p) => (
                <li key={p}>
                  Phone:{" "}
                  <a className="font-semibold text-ink hover:text-brand" href={`tel:${p.replace(/[^\d+]/g, "")}`}>
                    {p}
                  </a>
                </li>
              ))}
              {settings.contact.email && (
                <li>
                  E-mail:{" "}
                  <a className="break-all font-semibold text-ink hover:text-brand" href={`mailto:${settings.contact.email}`}>
                    {settings.contact.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
          <EnquiryForm type="QUOTE" showQuantity submitLabel="Request a quotation" />
        </div>
      </section>
    </>
  );
}
