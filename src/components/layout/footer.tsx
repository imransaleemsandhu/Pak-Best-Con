import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { SITE } from "@/config/site";
import type { Settings } from "@/services/settings";
import type { NavDepartment, NavDivision } from "./nav-types";

/**
 * Theme footer: an accent "call to action" band, then the near-black footer with five columns and a bottom row of
 * accepted payment methods. The theme's newsletter form is replaced by the quotation request the business actually
 * handles (there is no newsletter); social links are omitted because no accounts are configured. Every link points at
 * a real page; contact details and payment methods come from settings.
 */
export function Footer({ settings, divisions, departments }: { settings: Settings; divisions: NavDivision[]; departments: NavDepartment[] }) {
  const year = new Date().getFullYear();
  const heading = "mb-[1.125rem] text-base font-semibold text-white";
  const link = "inline-flex min-h-7 items-center transition-colors hover:text-white";
  const payments = [settings.commerce.codEnabled && "Cash on delivery", settings.commerce.bankTransferEnabled && "Bank transfer", settings.commerce.quoteEnabled && "Quotation"].filter(Boolean) as string[];
  return (
    <>
      {settings.commerce.quoteEnabled && (
        <section className="mt-20 bg-brand text-white sm:mt-24" aria-labelledby="cta-heading">
          <div className="container-wide flex flex-wrap items-center justify-between gap-7 py-[clamp(2.75rem,6vw,4.5rem)]">
            <div className="max-w-[45rem]">
              <p className="eyebrow text-white!">Bulk, export &amp; private label</p>
              <h2 id="cta-heading" className="mt-3.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.1] text-white">
                Buying in quantity? Get a quotation from the company that makes it.
              </h2>
            </div>
            <div className="flex flex-col items-start gap-3">
              <Link
                href="/contact"
                className="inline-flex h-[3.25rem] items-center justify-center bg-white px-8 text-[0.9375rem] font-medium uppercase tracking-[0.0625rem] text-ink transition-colors hover:bg-ink hover:text-white"
              >
                Request a quote
              </Link>
              <span className="text-[0.9375rem] text-white">Send the products, quantities and destination.</span>
            </div>
          </div>
        </section>
      )}
      <footer className={`bg-coal text-[0.9375rem] text-[#a8a8a8] ${settings.commerce.quoteEnabled ? "" : "mt-20 sm:mt-24"}`}>
        <div className="container-wide grid grid-cols-2 gap-9 py-[clamp(3.5rem,7vw,5.5rem)] pb-12 md:grid-cols-3 xl:grid-cols-[1.4fr_repeat(3,1fr)_1.4fr]">
          <div className="col-span-2 md:col-span-3 xl:col-span-1">
            <Logo theme="dark" className="mb-5 h-20" />
            <p className="max-w-sm leading-relaxed">
              {SITE.name} is a Pakistani group of companies manufacturing, supplying and exporting chemicals, sports equipment, footwear, garments and surgical instruments.
            </p>
          </div>
          <nav aria-label="Shop">
            <p className={heading}>Shop</p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/shop" className={link}>
                  All products
                </Link>
              </li>
              {departments.map((d) => (
                <li key={d.slug}>
                  <Link href={`/shop/${d.slug}`} className={link}>
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Company">
            <p className={heading}>Company</p>
            <ul className="space-y-1.5">
              <li><Link href="/about" className={link}>About us</Link></li>
              <li><Link href="/divisions" className={link}>Our companies</Link></li>
              {divisions.slice(0, 4).map((d) => (
                <li key={d.slug}>
                  <Link href={`/divisions/${d.slug}`} className={link}>
                    {d.shortName}
                  </Link>
                </li>
              ))}
              <li><Link href="/services" className={link}>Services &amp; fees</Link></li>
              <li><Link href="/sourcing" className={link}>Tell us what you need</Link></li>
              <li><Link href="/product-idea" className={link}>Submit your product idea</Link></li>
              <li><Link href="/contact" className={link}>Contact</Link></li>
            </ul>
          </nav>
          <nav aria-label="Help">
            <p className={heading}>Help</p>
            <ul className="space-y-1.5">
              <li><Link href="/account" className={link}>My account</Link></li>
              <li><Link href="/account/orders" className={link}>Track an order</Link></li>
              <li><Link href="/wishlist" className={link}>Wishlist</Link></li>
              <li><Link href="/cart" className={link}>Cart</Link></li>
              <li><Link href="/privacy" className={link}>Privacy policy</Link></li>
              <li><Link href="/terms" className={link}>Terms of sale</Link></li>
            </ul>
          </nav>
          <div className="col-span-2 md:col-span-3 xl:col-span-1">
            <p className={heading}>Contact</p>
            <ul className="space-y-3">
              {settings.contact.phones.length > 0 && (
                <li>
                  Call
                  <br />
                  {settings.contact.phones.map((p, i) => (
                    <span key={p}>
                      {i > 0 && " · "}
                      <a href={`tel:${p.replace(/[^\d+]/g, "")}`} className="text-white hover:text-signal">
                        {p}
                      </a>
                    </span>
                  ))}
                </li>
              )}
              {settings.contact.email && (
                <li>
                  <a href={`mailto:${settings.contact.email}`} className="break-all text-white hover:text-signal">
                    {settings.contact.email}
                  </a>
                </li>
              )}
              {settings.contact.offices.slice(0, 2).map((o) => (
                <li key={o.label}>
                  <span className="block text-white">{o.label}</span>
                  {o.address}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="container-wide flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[#262626] py-[1.375rem] text-sm">
          <p>
            © {year} {SITE.legalName}. All rights reserved. Prices in Pakistani Rupees (PKR).
          </p>
          {payments.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Ways to pay">
              {payments.map((p) => (
                <li key={p} className="border border-[#333] px-2.5 py-1 text-xs uppercase tracking-[0.0625rem]">
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
      </footer>
    </>
  );
}
