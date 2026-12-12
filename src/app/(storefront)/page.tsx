import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, FileText, MessagesSquare, PackageCheck, Truck } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { Reveal } from "@/components/motion/reveal";
import { ProductCard, ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/misc";
import { LOGO, SITE } from "@/config/site";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { cn } from "@/lib/utils";
import { countActiveProducts, getCategoryTree, getDivisions, getFeaturedProducts, getNewestProducts } from "@/services/catalog/queries";
import { getSettings } from "@/services/settings";

export const revalidate = 300;

const SERVICE = [
  { icon: PackageCheck, title: "Order online", text: "Add products to your cart and pay cash on delivery or by bank transfer. The delivery charge is shown before you confirm." },
  { icon: FileText, title: "Or ask for a quotation", text: "Bulk quantities, private label, made-to-order or export — the company that makes the product replies with a price." },
  { icon: BadgeCheck, title: "Confirmed before dispatch", text: "Our team reviews every order before it leaves. Signed-in customers follow its status from their account." },
  { icon: Truck, title: "Clear delivery costs", text: "The delivery charge is shown at checkout before you confirm; freight for bulk orders is quoted separately." },
];

/**
 * Bento layout: tile 0 is 2×2, tiles 1–4 fill the 2×2 beside it (lg, 4 columns). Tiles after that share the last row:
 * one tile spans all 4 columns, two tiles 2 each, three tiles 2/1/1. On mobile (2 columns) a lone last tile spans both.
 */
function bentoSpan(i: number, count: number): string | false {
  if (i < 5) return false;
  const rest = count - 5;
  const k = i - 5;
  const lg = rest === 1 ? "lg:col-span-4" : rest === 2 || (rest === 3 && k === 0) ? "lg:col-span-2" : "";
  const sm = (count - 1) % 2 === 1 && i === count - 1 ? "col-span-2" : "";
  return cn(sm, lg);
}

const linkArrow = "inline-flex items-center gap-1.5 rounded-full px-1 font-display text-sm font-semibold text-ink transition-colors hover:text-brand";

export default async function HomePage() {
  const [settings, divisions, tree, featured, productCount] = await Promise.all([getSettings(), getDivisions(), getCategoryTree(), getFeaturedProducts(8), countActiveProducts()]);
  const newest = await getNewestProducts(4, featured.map((p) => p.id));
  const departments = tree.roots.slice(0, 7);
  const surgical = divisions.find((d) => d.slug === "is-sandhu-surgical");
  const appUrl = process.env.APP_URL ?? "http://localhost:3100";
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: appUrl,
    logo: `${appUrl}${LOGO.png}`,
    email: settings.contact.email || undefined,
    subOrganization: divisions.map((d) => ({ "@type": "Organization", name: d.name })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c") }} />
      <Hero
        eyebrow={settings.hero.eyebrow}
        title={settings.hero.title}
        subtitle={settings.hero.subtitle}
        productCount={productCount}
        divisionCount={divisions.length}
        departments={departments.map((d) => ({ slug: d.slug, name: d.name, imagePath: d.imagePath }))}
      />

      {/* Group companies ticker (pauses on hover, static under reduced motion) */}
      <section aria-label="Companies in the group" className="marquee overflow-hidden border-y border-line bg-white py-5">
        <div className="marquee-track flex w-max gap-12 pr-12">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center gap-12" aria-hidden={copy === 1 || undefined}>
              {divisions.map((d) => (
                <li key={d.id} className="flex items-center gap-3 whitespace-nowrap font-display text-base font-semibold tracking-[-0.01em] text-ink/70">
                  <span className="size-2 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                  {d.name}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      {/* Departments — bento grid of real product photography */}
      <section className="container-wide py-20 sm:py-24" aria-labelledby="departments-heading">
        <SectionHeading
          eyebrow="Departments"
          title={<span id="departments-heading">Shop by department</span>}
          description="From Sialkot surgical steel to plant growth regulators — every department is run by the company that makes or supplies it."
          action={
            <Link href="/shop" className={linkArrow}>
              All products <ArrowRight className="size-4" />
            </Link>
          }
        />
        <ul className="mt-10 grid auto-rows-[12rem] grid-cols-2 gap-3 sm:auto-rows-[15rem] sm:gap-4 lg:grid-cols-4">
          {departments.map((c, i) => (
            <Reveal as="li" key={c.id} index={i % 4} className={cn(i === 0 && "col-span-2 row-span-2", bentoSpan(i, departments.length))}>
              <Link href={`/shop/${c.slug}`} className="group zoom-frame relative flex h-full flex-col justify-end overflow-hidden rounded-[var(--radius-xl)] bg-brand-deep p-4 text-white sm:p-6">
                {c.imagePath ? (
                  <Image src={c.imagePath} alt="" fill sizes={i === 0 ? "(min-width: 1024px) 45vw, 92vw" : "(min-width: 1024px) 24vw, 46vw"} className="object-cover" />
                ) : (
                  <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgb(255_194_26/0.35),transparent_55%)]" />
                )}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
                <span className="relative flex items-end justify-between gap-3">
                  <span className="min-w-0">
                    <span className={cn("block font-display font-semibold leading-tight tracking-[-0.02em]", i === 0 ? "text-2xl sm:text-3xl" : "text-base sm:text-lg")}>{c.name}</span>
                    {c.description && <span className={cn("mt-1 line-clamp-2 text-sm text-white/80", i === 0 ? "block max-w-md" : "hidden sm:block")}>{c.description}</span>}
                    {!c.imagePath && <span className="mt-1 block text-sm text-white/80">Made to order — send your specification.</span>}
                  </span>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur transition-colors group-hover:bg-signal group-hover:text-ink">
                    <ArrowUpRight className="size-5" aria-hidden />
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="bg-mist py-20 sm:py-24" aria-labelledby="featured-heading">
          <div className="container-wide">
            <SectionHeading
              eyebrow="Featured"
              title={<span id="featured-heading">Selected from across the group</span>}
              action={
                <Link href="/shop" className={linkArrow}>
                  View all {productCount} products <ArrowRight className="size-4" />
                </Link>
              }
            />
            <Reveal className="mt-10">
              <ProductGrid products={featured} />
            </Reveal>
          </div>
        </section>
      )}

      {/* Editorial promotion — surgical heritage (fact: IS Sandhu Surgical, trading since 1979) */}
      {surgical && (
        <section className="container-wide py-20 sm:py-24" aria-labelledby="surgical-heading">
          <div className="grid overflow-hidden rounded-[var(--radius-2xl)] bg-brand-deep text-white lg:grid-cols-2">
            <div className="relative flex flex-col justify-center p-8 sm:p-12 lg:p-16">
              <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-brand-light/25 blur-3xl" />
              <p className="eyebrow relative !text-signal">
                <span className="h-px w-6 bg-signal" aria-hidden /> Sialkot since 1979
              </p>
              <h2 id="surgical-heading" className="text-h2 relative mt-4 !text-white">
                Surgical, ENT and beauty instruments in polished stainless steel
              </h2>
              <p className="relative mt-5 max-w-lg text-white/75">{surgical.tagline}</p>
              <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild variant="accent" size="lg">
                  <Link href="/shop/surgical-instruments">
                    Shop instruments <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" className="border border-white/30 bg-transparent text-white hover:bg-white/10 hover:shadow-none">
                  <Link href={`/divisions/${surgical.slug}`}>About {surgical.shortName}</Link>
                </Button>
              </div>
            </div>
            <div className="zoom-frame relative min-h-[18rem] bg-stone lg:min-h-[32rem]">
              <Image src="/images/products/surgical/instrument-tray-studio.webp" alt="Stainless-steel instrument tray from IS Sandhu Surgical" fill sizes="(min-width: 1024px) 45vw, 92vw" className="object-cover" />
            </div>
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newest.length > 0 && (
        <section className="container-wide pb-20 sm:pb-24" aria-labelledby="new-heading">
          <SectionHeading
            eyebrow="Just added"
            title={<span id="new-heading">New in the catalogue</span>}
            action={
              <Link href="/shop?sort=newest" className={linkArrow}>
                Shop new arrivals <ArrowRight className="size-4" />
              </Link>
            }
          />
          <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {newest.map((p) => (
              <li key={p.id} className="w-[70vw] max-w-[18rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
                <ProductCard product={p} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Brand story — the proprietor's photo belongs here, not in the hero */}
      <section className="bg-mist py-20 sm:py-24" aria-labelledby="story-heading">
        <div className="container-wide grid grid-cols-1 items-center gap-12 lg:grid-cols-12 [&>*]:min-w-0">
          <Reveal className="relative lg:col-span-5">
            <div className="relative mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-[var(--radius-2xl)] bg-ink shadow-[var(--shadow-pop)]">
              {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
              <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover object-[50%_30%]" />
            </div>
            <span aria-hidden className="absolute -bottom-5 left-1/2 hidden -translate-x-1/2 rounded-full bg-white px-5 py-2.5 font-display text-sm font-semibold text-ink shadow-[var(--shadow-lift)] sm:block">
              Pak Bestcon Chemicals
            </span>
          </Reveal>
          <div className="lg:col-span-7">
            <SectionHeading eyebrow="The group" title={<span id="story-heading">{divisions.length} specialist companies, one point of contact</span>} />
            <p className="text-lead mt-6 max-w-2xl">
              PakBestCon brings together manufacturers and traders in Lahore and Sialkot. Each company keeps its own speciality; enquiries go to the company that makes or supplies the product, and the
              group coordinates quotations, orders and delivery.
            </p>
            <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {divisions.map((d) => (
                <li key={d.id}>
                  <Link href={`/divisions/${d.slug}`} className="lift group flex h-full items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-white p-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full font-display text-xs font-bold text-white" style={{ background: d.accentColor }} aria-hidden>
                      {d.shortName.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-semibold text-ink group-hover:text-brand">{d.name}</span>
                      <span className="block text-xs text-muted">{d._count.products > 0 ? `${d._count.products} products` : "Enquiries"}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand motion-reduce:transition-none" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="secondary" className="mt-8">
              <Link href="/about">About the group</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Service and trust highlights — factual */}
      <section className="container-wide py-20 sm:py-24" aria-labelledby="service-heading">
        <SectionHeading eyebrow="How ordering works" title={<span id="service-heading">Straightforward ordering, checked by people</span>} align="center" className="mx-auto" />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE.map((s, i) => (
            <Reveal as="li" key={s.title} index={i} className="rounded-[var(--radius-xl)] border border-line bg-white p-6 shadow-[var(--shadow-card)]">
              <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
                <s.icon className="size-6" aria-hidden />
              </span>
              <h3 className="text-h3 mt-5">{s.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Enquiries */}
      <section className="container-wide pb-8" id="enquire" aria-labelledby="enquire-heading">
        <div className="grid gap-10 rounded-[var(--radius-2xl)] border border-line bg-white p-6 shadow-[var(--shadow-card)] sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Enquiries and quotations" title={<span id="enquire-heading">Tell us what you need</span>} />
            <p className="mt-4 text-ink-soft">Send the products, quantities and destination. We reply by e-mail or phone, usually with a quotation.</p>
            <dl className="mt-8 space-y-5 text-sm">
              {settings.contact.phones.length > 0 && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Phone</dt>
                  <dd className="mt-1 space-y-0.5">
                    {settings.contact.phones.map((p) => (
                      <a key={p} className="block font-display font-semibold text-ink hover:text-brand" href={`tel:${p.replace(/[^\d+]/g, "")}`}>
                        {p}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
              {settings.contact.email && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">E-mail</dt>
                  <dd className="mt-1">
                    <a className="break-all font-display font-semibold text-ink hover:text-brand" href={`mailto:${settings.contact.email}`}>
                      {settings.contact.email}
                    </a>
                  </dd>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-brand-soft px-3 py-2.5 text-brand-strong">
                <MessagesSquare className="size-4 shrink-0" aria-hidden />
                Wholesale and export enquiries welcome.
              </div>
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
