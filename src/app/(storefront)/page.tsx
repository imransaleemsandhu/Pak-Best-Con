import Image from "next/image";
import Link from "next/link";
import { Hero, ServiceBar, type HeroBenefit } from "@/components/home/hero";
import { ProductCard } from "@/components/products/product-card";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Button } from "@/components/ui/button";
import { LOGO, SITE } from "@/config/site";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getCategoryProductCounts, getCategoryTree, getDivisions, getFeaturedProducts } from "@/services/catalog/queries";
import { getSettings, type Settings } from "@/services/settings";

export const revalidate = 300;

/** Ordering facts for the service bar, derived from the live commerce settings (nothing the store does not do). */
function benefitsFrom(commerce: Settings["commerce"]): HeroBenefit[] {
  const pay = [commerce.codEnabled && "cash on delivery", commerce.bankTransferEnabled && "bank transfer"].filter(Boolean) as string[];
  const list: HeroBenefit[] = [];
  if (pay.length) list.push({ icon: "wallet", title: "Pay your way", text: pay.join(" or ").replace(/^./, (c) => c.toUpperCase()) });
  list.push(
    commerce.freeDeliveryThresholdMinor !== null
      ? { icon: "truck", title: `Free delivery over ${formatPrice(commerce.freeDeliveryThresholdMinor)}`, text: "Otherwise shown before you confirm" }
      : { icon: "truck", title: "Delivery charge upfront", text: "Shown before you confirm the order" },
  );
  list.push({ icon: "check", title: "Checked before dispatch", text: "Our team reviews every order" });
  if (commerce.quoteEnabled) list.push({ icon: "quote", title: "Bulk and export quotes", text: "Priced by the company that makes it" });
  return list;
}

function SectionHead({ id, title, intro, href, cta }: { id: string; title: string; intro?: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <div className="max-w-2xl">
        <h2 id={id} className="text-h2">
          {title}
        </h2>
        {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
      </div>
      {href && cta && (
        <ArrowLink href={href} className="-mb-2 shrink-0 self-start sm:self-auto">
          {cta}
        </ArrowLink>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [settings, divisions, tree, featured, direct] = await Promise.all([getSettings(), getDivisions(), getCategoryTree(), getFeaturedProducts(10), getCategoryProductCounts()]);

  // Departments with their product counts rolled up from sub-categories (only departments that have products).
  const departments = tree.roots
    .map((r) => ({ ...r, count: (direct.get(r.id) ?? 0) + r.children.reduce((s, c) => s + (direct.get(c.id) ?? 0), 0) }))
    .filter((d) => d.count > 0);
  // Promotion: the first featured product genuinely on sale (a lower price than its compare-at price) with a photo.
  const offer = featured.find((p) => p.image && p.minPriceMinor !== null && p.compareAtMinor !== null && p.compareAtMinor > p.minPriceMinor) ?? null;
  const surgical = divisions.find((d) => d.slug === "is-sandhu-surgical");
  const surgicalRoot = tree.roots.find((c) => c.slug === "surgical-instruments");
  const companies = divisions.filter((d) => d.heroImage && d._count.products > 0).sort((a, b) => b._count.products - a._count.products).slice(0, 3);
  const productCount = departments.reduce((s, d) => s + d.count, 0);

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

  // Up to six departments: one large tile, one wide, two small, two wide (lg); a large tile then pairs below lg.
  const shown = Math.min(departments.length, 6);
  const tileClass = ["lg:col-span-2 lg:row-span-2", "lg:col-span-2", "", "", "lg:col-span-2", "lg:col-span-2"];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c") }} />
      <Hero eyebrow={settings.hero.eyebrow} title={settings.hero.title} subtitle={settings.hero.subtitle} />
      <ServiceBar items={benefitsFrom(settings.commerce)} />

      {/* ── Departments: image-led tiles with live product counts ── */}
      {departments.length > 0 && (
        <section className="container-wide pt-16 sm:pt-20" aria-labelledby="departments-heading">
          <SectionHead id="departments-heading" title="Shop by department" intro={`${productCount} products from the companies of the PakBestCon group.`} href="/shop" cta="All products" />
          <ul className="mt-8 grid auto-rows-[10.5rem] gap-3 sm:auto-rows-[14rem] sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:auto-rows-[15rem]">
            {departments.slice(0, shown).map((d, i) => (
              <li key={d.id} className={cn("min-w-0", tileClass[i], i === 0 && "sm:col-span-2 sm:row-span-2 lg:col-span-2", i > 0 && i === shown - 1 && (shown - 1) % 2 === 1 && "sm:col-span-2")}>
                <Link href={`/shop/${d.slug}`} className="zoom-frame group relative flex h-full flex-col justify-end overflow-hidden rounded-[var(--radius-lg)] bg-night p-5 text-white sm:p-6">
                  {d.imagePath && <Image src={d.imagePath} alt="" fill sizes={i === 0 ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw"} className="object-cover" />}
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-night/85 to-transparent" />
                  <span className="relative">
                    <span className={cn("block font-semibold leading-tight underline-offset-4 group-hover:underline", i === 0 ? "text-xl sm:text-2xl" : "text-lg")}>{d.name}</span>
                    <span className="mt-1 block text-sm text-white/75 tabular">
                      {d.count} product{d.count === 1 ? "" : "s"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Featured products ── */}
      {featured.length > 0 && (
        <section className="container-wide pt-20 sm:pt-24" aria-labelledby="featured-heading">
          <SectionHead id="featured-heading" title="Featured products" href="/shop" cta="Shop all" />
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {featured.map((p, i) => (
              // Full rows only: 10 = 2×5 (xl) = 5×2 (mobile); 8 at 4 columns, 9 at 3 columns.
              <li key={p.id} className={cn("min-w-0", i >= 9 && "md:max-lg:hidden", i >= 8 && "lg:max-xl:hidden")}>
                <ProductCard product={p} className="h-full" priority={i < 2} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Offer: a real sale (current price below the compare-at price), image-led split ── */}
      {offer && (
        <section className="container-wide pt-20 sm:pt-24" aria-labelledby="offer-heading">
          <div className="grid items-center overflow-hidden rounded-[var(--radius-lg)] bg-tile md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="relative aspect-square">
              <Image src={offer.image!.url} alt={offer.image!.alt} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <p className="text-sm font-semibold text-sale">On sale</p>
              <h2 id="offer-heading" className="text-h2 mt-2">
                {offer.name}
              </h2>
              {offer.shortDescription && <p className="mt-3 max-w-md text-ink-soft">{offer.shortDescription}</p>}
              <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-2xl font-semibold text-sale tabular">{formatPrice(offer.minPriceMinor!)}</span>
                <span className="text-muted line-through tabular">
                  <span className="sr-only">was </span>
                  {formatPrice(offer.compareAtMinor!)}
                </span>
                {offer.isSamplePrice && <span className="text-xs text-muted">Illustrative price</span>}
              </p>
              <div className="mt-7">
                <Button asChild size="lg">
                  <Link href={`/product/${offer.slug}`}>View product</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Spotlight: surgical instruments (night, editorial list) ── */}
      {surgical && surgicalRoot && (
        <section className="mt-20 bg-night text-white sm:mt-24" aria-labelledby="surgical-heading">
          <div className="container-wide grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-night-raised">
              <Image src="/images/products/surgical/instrument-tray-studio.webp" alt="Stainless-steel instrument tray from IS Sandhu Surgical" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div>
              <p className="text-sm font-medium text-night-muted">{surgical.name} · Sialkot</p>
              <h2 id="surgical-heading" className="text-h2 mt-3 text-white!">
                Surgical instruments
              </h2>
              <p className="mt-3 max-w-md text-night-muted">{surgical.tagline}</p>
              <ul className="mt-7 border-t border-night-line">
                {surgicalRoot.children.map((c) => (
                  <li key={c.id} className="border-b border-night-line">
                    <Link href={`/shop/${c.slug}`} className="group flex min-h-12 items-center justify-between gap-4 py-2 text-white/90 hover:text-white">
                      <span>{c.name}</span>
                      <span aria-hidden className="text-white/40 transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-white motion-reduce:transition-none">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button asChild variant="inverse" size="lg">
                  <Link href={`/shop/${surgicalRoot.slug}`}>Shop all instruments</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── How ordering works: numbered steps, no cards ── */}
      <section className="container-wide pt-20 sm:pt-24" aria-labelledby="process-heading">
        <h2 id="process-heading" className="text-h2">
          How ordering works
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line md:border-t md:border-line">
          {[
            { title: "Order online", text: "Add products to your cart and pay by cash on delivery or bank transfer. The delivery charge is shown before you confirm.", href: "/shop", cta: "Start shopping" },
            { title: "Or ask for a quotation", text: "Bulk quantities, private label, made-to-order or export: the company that makes the product replies with a price.", href: "/contact", cta: "Request a quote" },
            { title: "Follow your order", text: "Our team reviews every order before it leaves. Signed-in customers follow its status from their account.", href: "/account/orders", cta: "Your orders" },
          ].map((c, i) => (
            <li key={c.title} className="border-t border-line pt-6 md:border-t-0 md:px-8 md:pt-8 md:first:pl-0 md:last:pr-0">
              <span className="text-sm font-semibold text-muted tabular">0{i + 1}</span>
              <h3 className="text-h3 mt-3">{c.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{c.text}</p>
              <ArrowLink href={c.href} className="mt-3">
                {c.cta}
              </ArrowLink>
            </li>
          ))}
        </ol>
      </section>

      {/* ── The companies (in place of a blog: the group has no news feed) ── */}
      {companies.length > 0 && (
        <section className="container-wide pt-20 sm:pt-24" aria-labelledby="companies-heading">
          <SectionHead id="companies-heading" title="The companies behind the catalogue" intro="Each keeps its own speciality; your enquiry goes to the one that makes or supplies the product." href="/divisions" cta="All companies" />
          <ul className="mt-8 grid gap-10 md:grid-cols-3 md:gap-6">
            {companies.map((d) => (
              <li key={d.id} className="min-w-0">
                <Link href={`/divisions/${d.slug}`} className="group block">
                  <span className="zoom-frame relative block aspect-[3/2] overflow-hidden rounded-[var(--radius-lg)] bg-tile">
                    <Image src={d.heroImage!} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  </span>
                  <span className="mt-4 block text-sm text-muted tabular">{d._count.products} products</span>
                  <span className="mt-1 block text-lg font-semibold leading-snug text-ink underline-offset-4 group-hover:underline">{d.name}</span>
                  <span className="mt-1.5 line-clamp-2 block text-ink-soft">{d.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
