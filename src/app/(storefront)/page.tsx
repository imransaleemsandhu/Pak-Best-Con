import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { ProductOrbit } from "@/components/home/product-orbit";
import { ProductRail } from "@/components/home/product-rail";
import { Reveal } from "@/components/motion/reveal";
import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { LOGO, SITE } from "@/config/site";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { countActiveProducts, getCategoryTree, getDivisions, getFeaturedProducts, getNewestProducts } from "@/services/catalog/queries";
import { getSettings } from "@/services/settings";

export const revalidate = 300;

/** Factual description of how ordering works (payment methods and review step exist in the checkout and admin). */
const PROCESS = [
  { title: "Order online", text: "Add products to your cart and pay cash on delivery or by bank transfer. The delivery charge is shown before you confirm." },
  { title: "Or ask for a quotation", text: "Bulk quantities, private label, made-to-order or export — the company that makes the product replies with a price." },
  { title: "Checked before dispatch", text: "Our team reviews every order before it leaves. Signed-in customers follow its status from their account." },
  { title: "Freight quoted separately", text: "Delivery for retail orders is charged at checkout; freight for bulk and export orders is quoted with the price." },
];

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const inWords = (n: number) => NUMBER_WORDS[n] ?? String(n);

const textLink = "inline-flex items-center gap-1.5 py-2 text-sm font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-colors hover:text-brand hover:decoration-brand";

export default async function HomePage() {
  const [settings, divisions, tree, featured, productCount] = await Promise.all([getSettings(), getDivisions(), getCategoryTree(), getFeaturedProducts(10), countActiveProducts()]);
  const newest = await getNewestProducts(4, featured.map((p) => p.id));
  const departments = tree.roots.slice(0, 7);
  const surgical = divisions.find((d) => d.slug === "is-sandhu-surgical");
  const surgicalRoot = tree.roots.find((c) => c.slug === "surgical-instruments");
  // Photographed products only (line drawings read poorly at an angle in the 3D ring).
  const orbitImages = [...featured, ...newest]
    .filter((p) => p.image && !p.image.url.includes("/images/surgical/"))
    .slice(0, 12)
    .map((p) => ({ src: p.image!.url, alt: p.name }));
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
      <Hero eyebrow={settings.hero.eyebrow} title={settings.hero.title} subtitle={settings.hero.subtitle} departments={departments.map((d) => ({ slug: d.slug, name: d.name }))} />

      {/* ── Departments: editorial index. Rows reveal a photograph on hover/focus (desktop); thumbnails on touch. ── */}
      <section className="container-wide py-20 sm:py-28" aria-labelledby="departments-heading">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Index</p>
            <h2 id="departments-heading" className="text-h2 mt-3 max-w-[12ch]">
              Shop by <span className="serif-accent">department</span>
            </h2>
            <p className="mt-4 max-w-sm text-ink-soft">Every department is run by the company that makes or supplies its products — from Sialkot surgical steel to plant growth regulators.</p>
            <Link href="/shop" className={`${textLink} mt-4`}>
              All {productCount} products <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ol className="border-t border-ink lg:col-span-8">
            {departments.map((c, i) => (
              <li key={c.id} className="border-b border-line">
                <Link href={`/shop/${c.slug}`} className="group relative grid grid-cols-[auto_1fr_auto] items-center gap-4 py-5 sm:gap-6 sm:py-6">
                  <span className="w-8 font-mono text-xs text-muted tabular">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex min-w-0 items-center gap-4">
                    {c.imagePath && (
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-stone md:hidden">
                        <Image src={c.imagePath} alt="" fill sizes="56px" className="object-cover" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-[clamp(1.25rem,1rem+1vw,1.875rem)] font-semibold leading-tight tracking-[-0.03em] text-ink transition-colors group-hover:text-brand">{c.name}</span>
                      {c.description && <span className="mt-1 line-clamp-1 block text-sm text-muted">{c.description}</span>}
                    </span>
                  </span>
                  <ArrowUpRight className="size-5 text-muted transition-[color,transform] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand motion-reduce:transition-none" aria-hidden />
                  {c.imagePath && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute right-16 top-1/2 z-10 hidden aspect-[4/3] w-56 -translate-y-1/2 rotate-[-2deg] scale-95 overflow-hidden rounded-[var(--radius-lg)] bg-stone opacity-0 shadow-[var(--shadow-pop)] transition-[opacity,transform] duration-300 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 md:block motion-reduce:transition-none"
                    >
                      <Image src={c.imagePath} alt="" fill sizes="224px" className="object-cover" />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── The catalogue in the round: pinned, scroll-driven 3D ring of real product photographs ── */}
      {orbitImages.length >= 6 && (
        <ProductOrbit images={orbitImages}>
          <p className="eyebrow">The catalogue</p>
          <h2 id="orbit-heading" className="text-h2 mt-3 max-w-[14ch]">
            {productCount} products, <span className="serif-accent">{inWords(divisions.length).toLowerCase()} companies</span>
          </h2>
          <p className="mt-4 max-w-sm text-ink-soft">Footwear, denim, sports equipment, instruments and chemicals — photographed as they are sold, with prices online or on request.</p>
          <Button asChild className="mt-7">
            <Link href="/shop">
              Browse everything <ArrowRight />
            </Link>
          </Button>
        </ProductOrbit>
      )}

      {/* ── Featured: horizontal rail ── */}
      {featured.length > 0 && (
        <section className="container-wide py-20 sm:py-28" aria-labelledby="featured-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Featured</p>
              <h2 id="featured-heading" className="text-h2 mt-3">
                Selected from across the group
              </h2>
            </div>
            <Link href="/shop" className={textLink}>
              View all products <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="mt-8">
            <ProductRail label="featured products">
              {featured.map((p) => (
                <li key={p.id} className="w-[72vw] max-w-[19rem] shrink-0 snap-start sm:w-[42vw] lg:w-[23%]">
                  <ProductCard product={p} className="h-full" />
                </li>
              ))}
            </ProductRail>
          </div>
        </section>
      )}

      {/* ── Sialkot instruments: sticky image, scrolling chapters (one per real sub-category) ── */}
      {surgical && surgicalRoot && (
        <section className="bg-brand-deep text-white" aria-labelledby="surgical-heading">
          <div className="container-wide grid gap-12 py-20 sm:py-28 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
                <div className="scroll-grow relative aspect-[4/5] overflow-hidden rounded-[var(--radius-2xl)] bg-stone sm:aspect-[5/4] lg:aspect-[4/5]">
                  <Image src="/images/products/surgical/instrument-tray-studio.webp" alt="Stainless-steel instrument tray from IS Sandhu Surgical" fill sizes="(min-width: 1024px) 44vw, 92vw" className="object-cover" />
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 lg:py-16">
              <p className="eyebrow text-signal!">Sialkot · since 1979</p>
              <h2 id="surgical-heading" className="text-h2 mt-3 max-w-[16ch] text-white!">
                Instruments in <span className="serif-accent">polished</span> stainless steel
              </h2>
              <p className="mt-5 max-w-md text-white/70">{surgical.tagline}</p>
              <ol className="mt-14 space-y-4">
                {surgicalRoot.children.map((c, i) => (
                  <li key={c.id} className="scroll-in">
                    <Link href={`/shop/${c.slug}`} className="group block rounded-[var(--radius-xl)] border border-white/12 p-6 transition-colors hover:border-signal/60 hover:bg-white/[0.04] sm:p-8">
                      <span className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</span>
                      <span className="mt-3 flex items-center justify-between gap-4">
                        <span className="text-[clamp(1.25rem,1.05rem+0.8vw,1.75rem)] font-semibold tracking-[-0.03em]">{c.name}</span>
                        <ArrowUpRight className="size-5 shrink-0 text-white/50 transition-colors group-hover:text-signal" aria-hidden />
                      </span>
                      {c.description && <span className="mt-2 block max-w-md text-[0.9375rem] leading-relaxed text-white/65">{c.description}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Button asChild variant="secondary" size="lg" className="border-white bg-white text-ink hover:bg-brand-soft">
                  <Link href={`/shop/${surgicalRoot.slug}`}>
                    Shop instruments <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="text-white hover:bg-white/10">
                  <Link href={`/divisions/${surgical.slug}`}>About {surgical.shortName}</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── New arrivals: plain four-up grid ── */}
      {newest.length > 0 && (
        <section className="container-wide py-20 sm:py-28" aria-labelledby="new-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Just added</p>
              <h2 id="new-heading" className="text-h2 mt-3">
                New in the catalogue
              </h2>
            </div>
            <Link href="/shop?sort=newest" className={textLink}>
              Shop new arrivals <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {newest.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── The group: proprietor portrait (moved out of the hero) and the company directory ── */}
      <section className="scroll-tint border-y border-line py-20 sm:py-28" aria-labelledby="story-heading">
        <div className="container-wide grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
          <Reveal className="lg:col-span-5">
            <figure className="mx-auto max-w-sm lg:mx-0">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-xl)] bg-ink">
                {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
                <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover object-[50%_30%]" />
              </div>
              <figcaption className="mt-3 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted">Pak Bestcon Chemicals · Lahore</figcaption>
            </figure>
          </Reveal>
          <div className="lg:col-span-7">
            <p className="eyebrow">The group</p>
            <h2 id="story-heading" className="text-h2 mt-3 max-w-[18ch]">
              {inWords(divisions.length)} specialist companies, <span className="serif-accent">one point of contact</span>
            </h2>
            <p className="text-lead mt-6 max-w-2xl">
              PakBestCon brings together manufacturers and traders in Lahore and Sialkot. Each company keeps its own speciality; enquiries go to the company that makes or supplies the product, and the
              group coordinates quotations, orders and delivery.
            </p>
            <ul className="mt-10 border-t border-line-strong">
              {divisions.map((d) => (
                <li key={d.id} className="border-b border-line-strong/70">
                  <Link href={`/divisions/${d.slug}`} className="group flex items-center gap-4 py-4">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate font-medium text-ink transition-colors group-hover:text-brand">{d.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted tabular">{d._count.products > 0 ? `${d._count.products} products` : "Enquiries"}</span>
                    <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand motion-reduce:transition-none" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/about" className={`${textLink} mt-6`}>
              About the group <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ── How ordering works: numbered columns, no icons ── */}
      <section className="container-wide py-20 sm:py-28" aria-labelledby="process-heading">
        <p className="eyebrow">How ordering works</p>
        <h2 id="process-heading" className="text-h2 mt-3 max-w-[20ch]">
          Straightforward ordering, <span className="serif-accent">checked by people</span>
        </h2>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((s, i) => (
            <Reveal as="li" key={s.title} index={i} className="border-t border-ink pt-5">
              <span className="font-mono text-xs text-brand">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-6 text-lg font-semibold tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── Enquiries ── */}
      <section className="container-wide pb-12" id="enquire" aria-labelledby="enquire-heading">
        <div className="grid gap-10 rounded-[var(--radius-2xl)] bg-mist p-6 ring-1 ring-line sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
          <div className="lg:col-span-4">
            <p className="eyebrow">Enquiries and quotations</p>
            <h2 id="enquire-heading" className="text-h2 mt-3">
              Tell us what <span className="serif-accent">you need</span>
            </h2>
            <p className="mt-4 text-ink-soft">Send the products, quantities and destination. We reply by e-mail or phone, usually with a quotation. Wholesale and export enquiries are welcome.</p>
            <dl className="mt-8 space-y-5 text-sm">
              {settings.contact.phones.length > 0 && (
                <div>
                  <dt className="eyebrow text-muted!">Phone</dt>
                  <dd className="mt-1.5 space-y-0.5">
                    {settings.contact.phones.map((p) => (
                      <a key={p} className="block text-base font-medium text-ink hover:text-brand" href={`tel:${p.replace(/[^\d+]/g, "")}`}>
                        {p}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
              {settings.contact.email && (
                <div>
                  <dt className="eyebrow text-muted!">E-mail</dt>
                  <dd className="mt-1.5">
                    <a className="break-all text-base font-medium text-ink hover:text-brand" href={`mailto:${settings.contact.email}`}>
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
