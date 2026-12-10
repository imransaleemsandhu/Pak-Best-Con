import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { Reveal } from "@/components/motion/reveal";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/misc";
import { LOGO, SITE } from "@/config/site";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { countActiveProducts, getCategoryTree, getDivisions, getFeaturedProducts } from "@/services/catalog/queries";
import { getSettings } from "@/services/settings";

export const revalidate = 300;

const ORDERING_STEPS = [
  {
    title: "Order online",
    text: "Add products to your cart and pay cash on delivery or by bank transfer. The delivery charge is shown before you confirm.",
  },
  {
    title: "Or ask for a quotation",
    text: "For bulk quantities, private label, made-to-order or export, send your requirements. The company that makes or supplies the product replies with a price.",
  },
  {
    title: "We confirm before dispatch",
    text: "Our team reviews every order before it is dispatched. Signed-in customers can follow its status from their account.",
  },
];

export default async function HomePage() {
  const [settings, divisions, tree, featured, productCount] = await Promise.all([getSettings(), getDivisions(), getCategoryTree(), getFeaturedProducts(8), countActiveProducts()]);
  const departments = tree.roots.slice(0, 8);
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: process.env.APP_URL ?? "http://localhost:3100",
    logo: `${process.env.APP_URL ?? "http://localhost:3100"}${LOGO.png}`,
    email: settings.contact.email || undefined,
    subOrganization: divisions.map((d) => ({ "@type": "Organization", name: d.name })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c") }} />
      <Hero eyebrow={settings.hero.eyebrow} title={settings.hero.title} subtitle={settings.hero.subtitle} productCount={productCount} divisionCount={divisions.length} />

      {/* Departments — numbered index with captions under the image, like a printed catalogue */}
      <section className="container-wide py-16 sm:py-20" aria-labelledby="departments-heading">
        <SectionHeading
          eyebrow="Departments"
          title={<span id="departments-heading">Shop by department</span>}
          action={
            <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-brand">
              All products <ArrowRight className="size-4" />
            </Link>
          }
        />
        <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {departments.map((c, i) => (
            <Reveal as="li" key={c.id} index={i % 4}>
              <Link href={`/shop/${c.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-mist">
                  {c.imagePath ? (
                    <Image src={c.imagePath} alt="" fill sizes="(min-width: 1024px) 22vw, 46vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
                  ) : (
                    // No photography supplied for this department yet: a typographic tile rather than a borrowed image.
                    <span className="absolute inset-0 flex flex-col justify-end bg-stone p-4 sm:p-5">
                      <span className="font-mono text-xs text-muted">Made to order</span>
                      <span className="mt-1 text-sm text-ink-soft">Send your specification for a quotation.</span>
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-3 border-b border-line pb-3 transition-colors group-hover:border-ink">
                  <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="min-w-0 flex-1 text-base font-medium leading-snug text-ink sm:text-lg">{c.name}</h3>
                  <ArrowUpRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-ink" aria-hidden />
                </div>
                {c.description && <p className="mt-2 line-clamp-2 hidden text-sm text-muted sm:block">{c.description}</p>}
              </Link>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* The companies — a directory, not a card grid */}
      <section className="border-y border-line bg-mist py-16 sm:py-20" aria-labelledby="divisions-heading">
        <div className="container-wide grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">The group</p>
            <h2 id="divisions-heading" className="text-h2 mt-2">
              Seven companies, one point of contact
            </h2>
            <p className="mt-4 max-w-md text-ink-soft">
              PakBestCon brings together manufacturers and traders in Lahore and Sialkot. Each company keeps its own speciality; enquiries go to the company that makes or supplies the product, and the group
              coordinates quotations, orders and delivery.
            </p>
            <Button asChild variant="secondary" className="mt-6">
              <Link href="/about">About the group</Link>
            </Button>
          </div>
          <ul className="divide-y divide-line border-y border-line lg:col-span-8">
            {divisions.map((d) => (
              <li key={d.id}>
                <Link href={`/divisions/${d.slug}`} className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 py-4 sm:gap-6 sm:py-5">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-white ring-1 ring-line sm:size-16">
                    {d.heroImage ? (
                      <Image src={d.heroImage} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-medium" style={{ color: d.accentColor }}>
                        {d.shortName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute inset-y-0 left-0 w-1" style={{ background: d.accentColor }} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-medium text-ink group-hover:text-brand sm:text-lg">{d.name}</span>
                    <span className="mt-0.5 line-clamp-1 block text-sm text-muted">{d.tagline}</span>
                  </span>
                  <span className="flex items-center gap-3 text-right">
                    <span className="hidden font-mono text-xs text-muted sm:block">{d._count.products > 0 ? `${d._count.products} products` : "Enquiries"}</span>
                    <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink motion-reduce:transition-none" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="container-wide py-16 sm:py-20" aria-labelledby="featured-heading">
          <SectionHeading
            eyebrow="Catalogue"
            title={<span id="featured-heading">Featured products</span>}
            action={
              <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-brand">
                View all {productCount} products <ArrowRight className="size-4" />
              </Link>
            }
          />
          <Reveal className="mt-8">
            <ProductGrid products={featured} />
          </Reveal>
        </section>
      )}

      {/* How ordering works — factual, numbered */}
      <section className="bg-ink py-16 text-white sm:py-20" aria-labelledby="ordering-heading">
        <div className="container-wide grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-white/60">Ordering</p>
            <h2 id="ordering-heading" className="text-h2 mt-2 text-white">
              How ordering works
            </h2>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {ORDERING_STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-white/25 pt-5">
                <span className="font-mono text-sm text-white/55">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-medium text-white">{s.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Enquiries */}
      <section className="container-wide py-16 sm:py-20" id="enquire" aria-labelledby="enquire-heading">
        <div className="grid gap-10 border-t border-ink/80 pt-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Enquiries and quotations</p>
            <h2 id="enquire-heading" className="text-h2 mt-2">
              Tell us what you need
            </h2>
            <p className="mt-4 text-ink-soft">Send the products, quantities and destination. We reply by e-mail or phone, usually with a quotation.</p>
            <dl className="mt-8 space-y-4 text-sm">
              {settings.contact.phones.length > 0 && (
                <div>
                  <dt className="eyebrow">Phone</dt>
                  <dd className="mt-1 space-y-0.5">
                    {settings.contact.phones.map((p) => (
                      <a key={p} className="block font-medium text-ink hover:text-brand" href={`tel:${p.replace(/[^\d+]/g, "")}`}>
                        {p}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
              {settings.contact.email && (
                <div>
                  <dt className="eyebrow">E-mail</dt>
                  <dd className="mt-1">
                    <a className="break-all font-medium text-ink hover:text-brand" href={`mailto:${settings.contact.email}`}>
                      {settings.contact.email}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
          <div className="lg:col-span-8">
            <EnquiryForm type="QUOTE" showQuantity submitLabel="Request a quotation" />
          </div>
        </div>
      </section>
    </>
  );
}
