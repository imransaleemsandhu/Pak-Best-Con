import Image from "next/image";
import Link from "next/link";
import { Banknote, CircleCheck, FlaskConical, Globe, Leaf, Phone, Scissors, ShieldCheck, Sprout, Stethoscope, Store, Sun, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { DepartmentTabs } from "@/components/home/department-tabs";
import { HeroSlider, type HeroSlide } from "@/components/home/hero-slider";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { ProductCard } from "@/components/products/product-card";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Button } from "@/components/ui/button";
import { LOGO, SITE } from "@/config/site";
import { describeServiceFee, formatServiceFee } from "@/config/services";
import { THEME_IMAGES } from "@/config/theme-images";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getCategoryProductCounts, getCategoryTree, getDepartmentShowcase, getDivisions, getFeaturedProducts, getProductLinks } from "@/services/catalog/queries";
import { getServiceOffers, getSettings, type Settings } from "@/services/settings";

/** Product-idea service promises (owner reference 2026-12-16): confidentiality, NDA, intellectual property. */
const IDEA_PROMISES = [
  ["Confidential", "Your design and information are seen only by the people working on your request."],
  ["NDA on request", "We sign a non-disclosure agreement before discussing the full details."],
  ["Your intellectual property", "We never use, share or sell your design without your written permission."],
] as const;

export const revalidate = 300;

/**
 * Crop goals, built only from each product's own listing ("Listed by the supplier for …"). No dosage or efficacy
 * claims: a goal simply lists the products whose listing names that use.
 */
const CROP_GOALS = [
  { key: "roots", title: "Roots & cuttings", tone: "bg-goal-leaf", ink: "text-goal-leaf-ink", icon: Sprout, slugs: ["indole-3-butyric-acid-technical", "indole-3-acetic-acid", "naphthalene-acetic-acid-98"] },
  { key: "flower", title: "Flowering & fruit set", tone: "bg-goal-bloom", ink: "text-goal-bloom-ink", icon: Leaf, slugs: ["naphthalene-acetic-acid-98", "beta-naphthoxyacetic-acid", "6-benzylaminopurine", "gibberellic-acid-10"] },
  { key: "stress", title: "Heat, drought & salinity", tone: "bg-goal-sky", ink: "text-goal-sky-ink", icon: ShieldCheck, slugs: ["glycine-betaine", "natca", "abscisic-acid", "da-6-98"] },
  { key: "growth", title: "Growth & yield", tone: "bg-goal-sun", ink: "text-goal-sun-ink", icon: Sun, slugs: ["triacontanol-5", "sodium-nitrophenolate-98", "da-6-98", "gibberellic-acid-10"] },
] as const;

const DENIM_WASHES = ["stone", "tint", "fade", "acid", "mud"] as const;
const DENIM_SLUG = "straight-fit-denim-jeans";

/** Who the catalogue is for — each line points at the products it describes (not a claim about existing customers). */
const AUDIENCES = [
  { title: "Clinics & hospitals", text: "Artery forceps, scissors, needle holders and stainless hollow ware.", href: "/shop/surgical-instruments", icon: Stethoscope },
  { title: "Salons & barbers", text: "Hairdressing scissors and beauty instruments.", href: "/shop/ent-beauty-instruments", icon: Scissors },
  { title: "Gyms & sports clubs", text: "Leather boxing kits, boxing boots and carbon padel rackets.", href: "/shop/sports-equipment", icon: Trophy },
  { title: "Farms & agri dealers", text: "Plant growth regulators in 25 g and 100 g bottles.", href: "/shop/plant-growth-regulators", icon: Sprout },
  { title: "Retailers", text: "Denim jeans and leather footwear, retail or in bulk.", href: "/shop/denim", icon: Store },
  { title: "Formulators & importers", text: "Technical-grade chemicals and export quotations.", href: "/shop/technical-grade-chemicals", icon: FlaskConical },
];

function SectionHead({ id, eyebrow, title, action, className }: { id: string; eyebrow: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <Reveal className={cn("mb-[clamp(1.75rem,4vw,2.75rem)] flex flex-wrap items-end justify-between gap-5", className)}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="text-h1 mt-3.5">
          {title}
        </h2>
      </div>
      {action}
    </Reveal>
  );
}

function features(settings: Settings, phone: string | undefined) {
  const { commerce } = settings;
  const pay = [commerce.codEnabled && "Cash on delivery", commerce.bankTransferEnabled && "bank transfer"].filter(Boolean) as string[];
  const list: { icon: typeof Banknote; title: string; text: string }[] = [];
  if (pay.length) list.push({ icon: Banknote, title: pay.join(" or "), text: "Across Pakistan" });
  if (commerce.quoteEnabled) list.push({ icon: Globe, title: "Bulk & export quotations", text: "Priced by the company that makes it" });
  list.push({ icon: CircleCheck, title: "Checked before dispatch", text: "Our team reviews every order" });
  if (phone) list.push({ icon: Phone, title: "Talk to us", text: phone });
  return list;
}

export default async function HomePage() {
  const [settings, divisions, tree, featured, direct, links, serviceOffers] = await Promise.all([
    getSettings(),
    getDivisions(),
    getCategoryTree(),
    getFeaturedProducts(8),
    getCategoryProductCounts(),
    getProductLinks([...new Set([...CROP_GOALS.flatMap((g) => g.slugs), DENIM_SLUG])]),
    getServiceOffers(),
  ]);
  const services = serviceOffers.filter((o) => o.visible);

  // Product counts rolled up through every level of sub-category.
  const descendants = (id: string): string[] => [id, ...tree.all.filter((c) => c.parentId === id).flatMap((c) => descendants(c.id))];
  const countOf = (id: string) => descendants(id).reduce((s, x) => s + (direct.get(x) ?? 0), 0);
  const departments = tree.roots.map((r) => ({ ...r, ids: descendants(r.id), count: countOf(r.id) })).filter((d) => d.count > 0);
  const productCount = departments.reduce((s, d) => s + d.count, 0);
  const circles = [...tree.roots, ...tree.roots.flatMap((r) => r.children)]
    .map((c) => ({ ...c, count: countOf(c.id) }))
    .filter((c) => c.imagePath && c.count > 0)
    .slice(0, 12);
  const pgrCount = (() => {
    const pgr = tree.all.find((c) => c.slug === "plant-growth-regulators");
    return pgr ? countOf(pgr.id) : 0;
  })();

  const tabs = await getDepartmentShowcase(
    departments.filter((d) => d.count >= 2).map((d) => ({ slug: d.slug, name: d.name, categoryIds: d.ids })),
    4,
  );

  const linkBySlug = new Map(links.map((l) => [l.slug, l]));
  const goals = CROP_GOALS.map((g) => ({ ...g, products: g.slugs.map((s) => linkBySlug.get(s)).filter((p): p is { slug: string; name: string } => Boolean(p)) })).filter((g) => g.products.length > 0);
  const denim = linkBySlug.get(DENIM_SLUG);
  // A real sale only: the first featured product priced below its compare-at price, with a photograph.
  const offer = featured.find((p) => p.image && p.minPriceMinor !== null && p.compareAtMinor !== null && p.compareAtMinor > p.minPriceMinor) ?? null;
  const { commerce, contact } = settings;
  const quote = commerce.quoteEnabled ? { href: "/contact", label: "Bulk quote" } : undefined;

  const has = (slug: string) => departments.some((d) => d.slug === slug) || tree.all.some((c) => c.slug === slug && countOf(c.id) > 0);
  const slides: HeroSlide[] = [
    { eyebrow: settings.hero.eyebrow || SITE.name, title: settings.hero.title, text: settings.hero.subtitle, primary: { href: "/shop", label: "Shop all products" }, secondary: quote, image: THEME_IMAGES.hero.group },
    ...(has("plant-growth-regulators")
      ? [{ eyebrow: "Agricultural chemicals", title: "Plant growth regulators.", text: `${pgrCount} plant growth regulators in 25 g and 100 g bottles, with technical grades for formulators and bulk buyers.`, primary: { href: "/shop/chemicals", label: "Shop chemicals" }, secondary: quote, image: THEME_IMAGES.hero.chemicals }]
      : []),
    ...(has("surgical-instruments")
      ? [{ eyebrow: "IS Sandhu Surgical", title: "Precision steel instruments.", text: "Artery forceps, surgical scissors, needle holders, hollow ware, ENT and beauty instruments in stainless steel.", primary: { href: "/shop/surgical-instruments", label: "Shop instruments" }, secondary: quote, image: THEME_IMAGES.hero.surgical }]
      : []),
    ...(has("padel")
      ? [{ eyebrow: "Padel & boxing", title: "Carbon rackets, leather kits.", text: "Carbon-face padel rackets with protective covers, and leather boxing kits with gloves, head and groin guards.", primary: { href: "/shop/sports-equipment", label: "Shop sports" }, secondary: quote, image: THEME_IMAGES.hero.padel }]
      : []),
    ...(has("shoes")
      ? [{ eyebrow: "FS Leather Garments and Shoes", title: "Leather shoes and boots.", text: "Leather loafers, monk straps, brogues and lace-up boxing boots, and leather garments made to order.", primary: { href: "/shop/shoes", label: "Shop shoes" }, secondary: quote, image: THEME_IMAGES.hero.footwear }]
      : []),
  ];

  const appUrl = process.env.APP_URL ?? "http://localhost:3100";
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: appUrl,
    logo: `${appUrl}${LOGO.png}`,
    email: contact.email || undefined,
    subOrganization: divisions.map((d) => ({ "@type": "Organization", name: d.name })),
  };

  const pay = [commerce.codEnabled && "cash on delivery", commerce.bankTransferEnabled && "bank transfer"].filter(Boolean) as string[];
  const faqs = [
    pay.length > 0 && { q: "How can I pay?", a: `Pay by ${pay.join(" or ")}. All prices are in Pakistani Rupees and are recalculated by our system when you check out.` },
    {
      q: "What does delivery cost?",
      a:
        commerce.freeDeliveryThresholdMinor !== null
          ? `Delivery is free on orders over ${formatPrice(commerce.freeDeliveryThresholdMinor)}. Otherwise the delivery charge is shown at checkout before you confirm.`
          : "The delivery charge is shown at checkout before you confirm your order.",
    },
    commerce.quoteEnabled && { q: "Can I order in bulk, private label or for export?", a: "Yes. Send a quotation request with the products, quantities and destination; the company that makes or supplies the product replies with a price. Some products are sold by quotation only." },
    { q: "How do I follow my order?", a: "Our team reviews every order before it is dispatched. If you are signed in, you can follow each order's status under My account → Orders." },
    { q: "Who will I be dealing with?", a: `${SITE.name} is a group of ${divisions.length} companies. Each product page shows the company that makes or supplies it, and enquiries go to that company.` },
  ].filter(Boolean) as { q: string; a: string }[];

  const marqueeWords = [...new Set(circles.map((c) => c.name))].slice(0, 8);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c") }} />
      <HeroSlider slides={slides} />

      {/* ── Feature strip (theme .features): ordering facts from the live settings ── */}
      <section aria-label="Ordering at a glance" className="border-b border-line">
        <ul className="container-wide grid grid-cols-[repeat(auto-fit,minmax(min(100%,14.375rem),1fr))] gap-[clamp(1rem,2vw,1.75rem)] py-[2.125rem]">
          {features(settings, contact.phones[0]).map((f, i) => (
            <Reveal as="li" key={f.title} index={i} className="flex items-center gap-4">
              <f.icon className="size-[2.375rem] shrink-0 text-accent" strokeWidth={1.4} aria-hidden />
              <div>
                <b className="block font-semibold text-ink first-letter:uppercase">{f.title}</b>
                <span className="text-sm text-muted">{f.text}</span>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ── Category circles ── */}
      {circles.length > 0 && (
        <section className="container-wide section-y" aria-labelledby="cats-heading">
          <SectionHead
            id="cats-heading"
            eyebrow="Departments"
            title="Shop by category"
            action={
              <Link href="/shop" className="link-ul font-semibold">
                All {productCount} products →
              </Link>
            }
          />
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(46%,9.375rem),1fr))] gap-x-[clamp(1rem,2vw,1.75rem)] gap-y-8">
            {circles.map((c, i) => (
              <Reveal as="li" key={c.id} index={i % 6}>
                <Link href={`/shop/${c.slug}`} className="group flex flex-col items-center gap-3.5 text-center font-medium text-ink">
                  <span className="relative block aspect-square w-[min(100%,10.625rem)] overflow-hidden rounded-full bg-tile transition-shadow duration-[350ms] group-hover:shadow-[0_0_0_4px_#fff,0_0_0_6px_var(--color-accent)]">
                    <Image src={c.imagePath!} alt="" fill sizes="170px" className="object-cover mix-blend-multiply transition-transform duration-700 ease-out-soft group-hover:scale-[1.08]" />
                  </span>
                  <span>
                    {c.name}
                    <small className="block text-[0.8125rem] font-normal text-muted tabular">
                      {c.count} product{c.count === 1 ? "" : "s"}
                    </small>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {/* ── Department tabs (theme "Trending now") ── */}
      {tabs.length > 0 && (
        <section className="section-y bg-tile" aria-labelledby="tabs-heading">
          <div className="container-wide">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <Reveal>
                <p className="eyebrow">Hand-picked</p>
                <h2 id="tabs-heading" className="text-h1 mt-3.5">
                  From every department
                </h2>
              </Reveal>
              <DepartmentTabs tabs={tabs} headingId="tabs-heading" />
            </div>
          </div>
        </section>
      )}

      {/* ── Promotional banners: the two ways of buying in quantity ── */}
      {commerce.quoteEnabled && (
        <section className="container-wide section-y grid gap-[clamp(1rem,2vw,1.75rem)] md:grid-cols-2" aria-label="Bulk and custom orders">
          {[
            { img: THEME_IMAGES.promoBulk, eyebrow: "Private label & made to order", title: "Denim under your label, leather made to order", cta: "Ask about custom orders →" },
            { img: THEME_IMAGES.promoExport, eyebrow: "Wholesale & export", title: "Buying in quantity?\nAsk for a quotation.", cta: "Request a quote →" },
          ].map((p, i) => (
            <Reveal key={p.eyebrow} index={i}>
              <Link href="/contact" className="group relative flex min-h-[23.75rem] flex-col justify-end gap-3 overflow-hidden p-[clamp(1.75rem,4vw,3.25rem)] text-white hover:text-white">
                <Image src={p.img.src} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-1000 ease-out-soft group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.62),rgb(0_0_0/0)_70%)]" />
                <span className="eyebrow relative text-white!">{p.eyebrow}</span>
                <span className="text-h1 relative max-w-[16ch] whitespace-pre-line text-white">{p.title}</span>
                <span className="link-ul relative self-start font-semibold">{p.cta}</span>
              </Link>
            </Reveal>
          ))}
        </section>
      )}

      {/* ── Deal: a genuine sale (no countdown — the store runs no timed offers) ── */}
      {offer && (
        <section className="container-wide section-y-sm" aria-labelledby="deal-heading">
          <Reveal className="grid overflow-hidden bg-ink text-white md:grid-cols-[1.1fr_1fr]">
            <div className="flex flex-col justify-center gap-[1.125rem] p-[clamp(2rem,5vw,4rem)]">
              <p className="eyebrow text-signal!">On sale now</p>
              <h2 id="deal-heading" className="text-h1 text-white">
                {offer.name}
              </h2>
              {offer.shortDescription && <p className="m-0 text-night-muted">{offer.shortDescription}</p>}
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[1.75rem] font-semibold text-white tabular">{formatPrice(offer.minPriceMinor!)}</span>
                <span className="text-night-muted line-through tabular">
                  <span className="sr-only">was </span>
                  {formatPrice(offer.compareAtMinor!)}
                </span>
                {offer.isSamplePrice && <span className="text-xs text-night-muted">Illustrative price</span>}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="accent" size="lg">
                  <Link href={`/product/${offer.slug}`}>View product</Link>
                </Button>
                {commerce.quoteEnabled && (
                  <Button asChild variant="inverse" size="lg">
                    <Link href="/contact">Ask for a bulk price</Link>
                  </Button>
                )}
              </div>
            </div>
            <div className="relative min-h-80 bg-white">
              <Image src={offer.image!.url} alt={offer.image!.alt} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
          </Reveal>
        </section>
      )}

      {/* ── Crop goal finder: plant growth regulators grouped by the use each listing names ── */}
      {goals.length > 0 && (
        <section className="container-wide section-y" aria-labelledby="goals-heading">
          <SectionHead
            id="goals-heading"
            eyebrow="Crop goal finder"
            title="What does your crop need?"
            action={
              <Link href="/shop/plant-growth-regulators" className="link-ul font-semibold">
                All plant growth regulators →
              </Link>
            }
          />
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13.125rem),1fr))] gap-[clamp(1rem,2vw,1.75rem)]">
            {goals.map((g, i) => (
              <Reveal as="li" key={g.key} index={i} className={cn("flex min-h-[14.375rem] flex-col gap-2.5 p-7", g.tone)}>
                <g.icon className={cn("size-11", g.ink)} strokeWidth={1.4} aria-hidden />
                <h3 className="text-[1.375rem] font-semibold">{g.title}</h3>
                <ul className="mt-auto space-y-1 text-[0.9375rem]">
                  {g.products.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/product/${p.slug}`} className="text-ink underline decoration-ink/25 underline-offset-4 hover:text-brand hover:decoration-brand">
                        {p.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </ul>
          <p className="mt-5 max-w-3xl text-sm text-muted">Grouped by the uses each product is listed for by its supplier. Read the product page and the label, and ask us before use; we give no dosage advice here.</p>
        </section>
      )}

      {/* ── Featured products (theme "Best sellers & new in": featured by the admin, not invented sales ranks) ── */}
      {featured.length > 0 && (
        <section className="section-y bg-tile" aria-labelledby="featured-heading">
          <div className="container-wide">
            <SectionHead
              id="featured-heading"
              eyebrow="Featured"
              title="Our pick of the catalogue"
              action={
                <Button asChild variant="secondary" size="sm">
                  <Link href="/shop">View all</Link>
                </Button>
              }
            />
            <ul className="grid grid-cols-2 gap-x-3 gap-y-[1.375rem] sm:gap-x-6 sm:gap-y-11 lg:grid-cols-4">
              {featured.map((p) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard product={p} className="h-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Denim lookbook: the five washes of one jean ── */}
      {denim && (
        <section className="container-wide section-y" aria-labelledby="denim-heading">
          <SectionHead id="denim-heading" eyebrow="Denim lookbook" title="One fit, five washes" />
          <ul className="scrollbar-none -mx-[var(--gutter)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] md:mx-0 md:grid md:grid-cols-5 md:gap-[clamp(1rem,2vw,1.75rem)] md:overflow-visible md:px-0">
            {DENIM_WASHES.map((w, i) => (
              <Reveal as="li" key={w} index={i} className="w-[62%] shrink-0 snap-start sm:w-[40%] md:w-auto">
                <Link href={`/product/${denim.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-tile">
                  <Image src={`/images/products/denim/straight-fit-jeans-${w}-wash-studio.webp`} alt={`${denim.name}, ${w} wash`} fill sizes="(min-width: 768px) 20vw, 62vw" className="object-cover transition-transform duration-1000 ease-out-soft group-hover:scale-[1.06]" />
                  <span className="absolute inset-x-4 bottom-4 flex justify-between bg-white px-[1.125rem] py-3.5 font-semibold capitalize text-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-white">
                    {w} wash <b aria-hidden>→</b>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {/* ── About band with live figures ── */}
      <section className="section-y bg-ink text-white" aria-labelledby="about-heading">
        <div className="container-wide grid items-center gap-[clamp(2rem,5vw,4.5rem)] md:grid-cols-2">
          <Reveal>
            <p className="eyebrow text-signal!">About {SITE.name}</p>
            <h2 id="about-heading" className="text-h1 mt-3.5 text-white">
              {divisions.length} companies, one order.
            </h2>
            <p className="mt-5 text-lg text-night-muted">
              {SITE.name} is a Pakistani group of companies manufacturing, supplying and exporting surgical instruments, chemicals, sports equipment, footwear and garments. Order from several companies in one cart.
            </p>
            <Button asChild variant="inverse" size="lg" className="mt-7">
              <Link href="/about">About the group</Link>
            </Button>
          </Reveal>
          <dl className="grid grid-cols-2 gap-8">
            {[
              { n: productCount, label: "products in the catalogue" },
              { n: divisions.length, label: "companies in the group" },
              { n: departments.length, label: "departments" },
              ...(pgrCount > 0 ? [{ n: pgrCount, label: "plant growth regulators" }] : []),
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-night-muted">{s.label}</dt>
                <dd className="text-[clamp(2.75rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.03em] text-white">
                  <CountUp value={s.n} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── How ordering works: four steps ── */}
      <section className="container-wide section-y" aria-labelledby="steps-heading">
        <SectionHead id="steps-heading" eyebrow="How it works" title="Ordering in four steps" />
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14.375rem),1fr))] gap-[clamp(1rem,2vw,1.75rem)]">
          {[
            { t: "Choose", p: commerce.quoteEnabled ? "Add products from any department to one cart, or send us your list for a quotation." : "Add products from any department to one cart." },
            { t: "Check out", p: `Give your delivery address${pay.length ? ` and choose ${pay.join(" or ")}` : ""}. The delivery charge is shown before you confirm.` },
            { t: "We review", p: "Our team checks every order and confirms it before dispatch." },
            { t: "Follow it", p: "Signed-in customers follow each order's status from their account." },
          ].map((s, i) => (
            <Reveal as="li" key={s.t} index={i} className="border-t-2 border-ink pt-[1.375rem]">
              <span className="text-sm font-semibold tracking-[0.125rem] text-brand tabular">0{i + 1}</span>
              <h3 className="my-2.5 text-[1.375rem] font-semibold">{s.t}</h3>
              <p className="text-ink-soft">{s.p}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── Who the products are for ── */}
      <section className="section-y bg-tile" aria-labelledby="audience-heading">
        <div className="container-wide">
          <SectionHead
            id="audience-heading"
            eyebrow="Who we supply"
            title="Built for businesses too"
            action={
              commerce.quoteEnabled ? (
                <Button asChild size="sm">
                  <Link href="/contact">Request a trade quote</Link>
                </Button>
              ) : undefined
            }
          />
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18.75rem),1fr))] gap-[clamp(1rem,2vw,1.75rem)]">
            {AUDIENCES.map((a, i) => (
              <Reveal as="li" key={a.title} index={i % 3}>
                <Link href={a.href} className="lift flex h-full flex-col gap-2.5 border border-line bg-white p-7 text-ink hover:text-ink">
                  <a.icon className="size-10 text-accent" strokeWidth={1.4} aria-hidden />
                  <h3 className="mt-1.5 text-xl font-semibold">{a.title}</h3>
                  <p className="text-[0.9375rem] text-ink-soft">{a.text}</p>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Global sourcing & consultancy: the fee schedule (admin-edited) and the requirement form ── */}
      <section className="container-wide section-y" aria-labelledby="services-heading">
        <SectionHead
          id="services-heading"
          eyebrow="Global sourcing & consultancy"
          title="Business solutions worldwide"
          action={<ArrowLink href="/services">See the fee schedule</ArrowLink>}
        />
        <ul className="grid gap-[clamp(1rem,2vw,1.75rem)] sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal as="li" key={s.id} index={i % 3}>
              <Link href={`/sourcing?service=${s.id}`} className="lift flex h-full flex-col border border-line bg-white p-7 text-ink hover:text-ink">
                <span className="text-sm font-semibold tracking-[0.125rem] text-brand tabular">0{i + 1}</span>
                <h3 className="mt-2.5 text-xl font-semibold">{s.title}</h3>
                <p className={cn("mt-3 text-[clamp(2rem,3.4vw,2.5rem)] font-semibold leading-none tracking-[-0.02em] tabular", i === 0 ? "text-accent" : "text-ink")}>
                  <span aria-hidden>{formatServiceFee(s.fee)}</span>
                  <span className="sr-only">{describeServiceFee(s.fee)}</span>
                </p>
                <p className="mt-3 flex-1 text-[0.9375rem] text-ink-soft">{s.description}</p>
                <span className="mt-5 text-[0.9375rem] font-semibold underline-offset-[6px]">Request this service →</span>
              </Link>
            </Reveal>
          ))}
          <Reveal as="li" index={services.length % 3} className={cn(services.length % 3 === 0 && "sm:col-span-2 lg:col-span-3")}>
            <div className="flex h-full flex-col justify-between gap-6 bg-ink p-7 text-white">
              <div>
                <p className="eyebrow text-signal!">Any product, any country</p>
                <h3 className="mt-3 text-[1.625rem] font-semibold leading-tight text-white">Tell us what you need</h3>
                <p className="mt-3 text-[0.9375rem] text-night-muted">A product, a supplier, a manufacturing partner or a business solution — send us your requirement and we recommend the right service.</p>
              </div>
              <Button asChild variant="inverse" className="self-start">
                <Link href="/sourcing">Send a requirement</Link>
              </Button>
            </div>
          </Reveal>
        </ul>
        <p className="mt-5 text-sm text-muted">Fees in US dollars: our own service fees, not government or regulated rates. Scope and fee are agreed in writing before work starts.</p>
      </section>

      {/* ── Submit your product idea / sample (owner reference 2026-12-16): products developed to the buyer's requirement ── */}
      <section className="bg-tile" aria-labelledby="idea-home-heading">
        <div className="container-wide section-y grid items-center gap-[clamp(2rem,5vw,4.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
          <Reveal>
            <p className="eyebrow">Built to your requirement</p>
            <h2 id="idea-home-heading" className="text-h1 mt-3.5">
              We don’t only find products. We make yours.
            </h2>
            <p className="text-lead mt-5">Send us your idea, drawing or sample — from Germany, Switzerland, Canada, Norway or any other country — and we develop and manufacture it to your requirement.</p>
            <p className="mt-4 text-ink-soft">More than 25 years of work across many products, with long relationships among innovators and manufacturers.</p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/product-idea">Submit your product idea</Link>
            </Button>
          </Reveal>
          <Reveal index={1}>
            <ul className="divide-y divide-line border-y border-line" aria-label="Your idea is protected">
              {IDEA_PROMISES.map(([t, d]) => (
                <li key={t} className="flex gap-4 py-5">
                  <ShieldCheck className="mt-0.5 size-6 shrink-0 text-accent" aria-hidden strokeWidth={1.75} />
                  <span>
                    <span className="block font-semibold text-ink">{t}</span>
                    <span className="mt-1 block text-[0.9375rem] text-ink-soft">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ── Big word marquee (decorative; pauses with the top-bar control and reduced motion) ── */}
      {marqueeWords.length > 0 && (
        <div className="marquee overflow-hidden border-y border-line py-[1.375rem]" aria-hidden>
          <div className="marquee-track [animation-duration:40s]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center">
                {marqueeWords.map((w, i) => (
                  <span key={w} className="flex items-center">
                    <span className={cn("whitespace-nowrap px-7 text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[1.1] tracking-[-0.03em]", i % 2 === 1 ? "text-transparent [-webkit-text-stroke:1.5px_var(--color-ink)]" : "text-ink")}>{w}</span>
                    <span className="text-[clamp(2.5rem,6vw,5rem)] text-accent">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── FAQ ── */}
      <section className="container-wide section-y grid items-start gap-[clamp(2rem,5vw,4.5rem)] md:grid-cols-2" aria-labelledby="faq-heading">
        <Reveal>
          <p className="eyebrow">Questions</p>
          <h2 id="faq-heading" className="text-h1 mt-3.5">
            Good to know
          </h2>
          <p className="text-lead mt-5">Can&apos;t find an answer? Send us your question and our team will reply.</p>
          <Button asChild variant="secondary" size="lg" className="mt-7">
            <Link href="/contact">Contact us</Link>
          </Button>
        </Reveal>
        <Reveal className="border-t border-line">
          {faqs.map((f) => (
            <details key={f.q} className="group/faq border-b border-line">
              <summary className="relative cursor-pointer list-none py-[1.375rem] pr-10 text-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="absolute right-1 top-1/2 -translate-y-1/2 text-[1.625rem] font-light transition-transform duration-300 group-open/faq:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[51.25rem] pb-[1.375rem] text-ink-soft">{f.a}</p>
            </details>
          ))}
        </Reveal>
      </section>
    </>
  );
}
