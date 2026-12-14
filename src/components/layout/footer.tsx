import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { ArrowLink } from "@/components/ui/arrow-link";
import { SITE } from "@/config/site";
import type { Settings } from "@/services/settings";
import type { NavDepartment, NavDivision } from "./nav-types";

/**
 * Night footer: one line inviting quotations (the store has no newsletter, so none is offered), then brand and
 * contact details plus three link columns. Every link points at a real page; contact data comes from settings.
 */
export function Footer({ settings, divisions, departments }: { settings: Settings; divisions: NavDivision[]; departments: NavDepartment[] }) {
  const year = new Date().getFullYear();
  const heading = "mb-4 text-sm font-semibold text-white";
  const link = "inline-flex min-h-7 items-center text-[0.9375rem] text-night-muted transition-colors hover:text-white";
  return (
    <footer className="mt-20 bg-night text-white sm:mt-24">
      <div className="border-b border-night-line">
        <div className="container-wide flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-semibold text-white">
            Bulk, export or private-label quantities?
            <span className="mt-1 block text-[0.9375rem] font-normal text-night-muted">Send the products, quantities and destination; the company that makes them replies with a quotation.</span>
          </p>
          <ArrowLink href="/contact" tone="light" className="shrink-0">
            Request a quotation
          </ArrowLink>
        </div>
      </div>

      <div className="container-wide grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-10">
        <div>
          <Logo variant="dark" className="h-14" />
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-night-muted">
            A Pakistani group of companies manufacturing, supplying and exporting chemicals, sports equipment, footwear, garments and surgical instruments.
          </p>
          <ul className="mt-6 space-y-3 text-[0.9375rem] text-night-muted">
            {settings.contact.phones.length > 0 && (
              <li className="flex items-start gap-3">
                <Phone className="mt-1 size-4 shrink-0 text-white/60" aria-hidden />
                <span>
                  {settings.contact.phones.map((p, i) => (
                    <span key={p}>
                      {i > 0 && " / "}
                      <a href={`tel:${p.replace(/[^\d+]/g, "")}`} className="hover:text-white">
                        {p}
                      </a>
                    </span>
                  ))}
                </span>
              </li>
            )}
            {settings.contact.email && (
              <li className="flex items-start gap-3">
                <Mail className="mt-1 size-4 shrink-0 text-white/60" aria-hidden />
                <a href={`mailto:${settings.contact.email}`} className="break-all hover:text-white">
                  {settings.contact.email}
                </a>
              </li>
            )}
            {settings.contact.offices.slice(0, 2).map((o) => (
              <li key={o.label} className="flex items-start gap-3">
                <MapPin className="mt-1 size-4 shrink-0 text-white/60" aria-hidden />
                <span>
                  <span className="block font-medium text-white">{o.label}</span>
                  {o.address}
                </span>
              </li>
            ))}
          </ul>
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
        <nav aria-label="Our companies">
          <p className={heading}>Our companies</p>
          <ul className="space-y-1.5">
            {divisions.map((d) => (
              <li key={d.slug}>
                <Link href={`/divisions/${d.slug}`} className={link}>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Customer care">
          <p className={heading}>Customer care</p>
          <ul className="space-y-1.5">
            <li><Link href="/contact" className={link}>Contact & quotations</Link></li>
            <li><Link href="/account" className={link}>My account</Link></li>
            <li><Link href="/account/orders" className={link}>Track an order</Link></li>
            <li><Link href="/wishlist" className={link}>Wishlist</Link></li>
            <li><Link href="/cart" className={link}>Cart</Link></li>
            <li><Link href="/about" className={link}>About the group</Link></li>
            <li><Link href="/privacy" className={link}>Privacy policy</Link></li>
            <li><Link href="/terms" className={link}>Terms of sale</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-night-line">
        <div className="container-wide flex flex-col gap-2 py-6 text-sm text-night-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.legalName}. All rights reserved.</p>
          <p>Prices in Pakistani Rupees (PKR). Orders are confirmed by our team before dispatch.</p>
        </div>
      </div>
    </footer>
  );
}
