import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { SITE } from "@/config/site";
import type { Settings } from "@/services/settings";
import type { NavDepartment, NavDivision } from "./nav-types";

export function Footer({ settings, divisions, departments }: { settings: Settings; divisions: NavDivision[]; departments: NavDepartment[] }) {
  const year = new Date().getFullYear();
  const heading = "mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-signal";
  const link = "text-sm text-white/75 transition-colors hover:text-white";
  return (
    <footer className="relative mt-24 overflow-hidden bg-brand-deep text-white">
      {/* Quotation call to action */}
      <div className="container-wide relative pt-12 sm:pt-16">
        <div className="relative flex flex-col gap-6 overflow-hidden rounded-[var(--radius-xl)] bg-signal p-7 text-ink sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/30 blur-2xl" />
          <div className="relative max-w-2xl">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-ink/70">Bulk, export and private label</p>
            <p className="mt-2 font-display text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-3xl">Need a quotation for larger quantities?</p>
          </div>
          <Link
            href="/contact"
            className="relative inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-ink px-7 font-display font-semibold text-white transition-colors hover:bg-brand-deep lg:self-auto"
          >
            Request a quotation <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </div>
      <div className="container-wide relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.2fr_1.1fr]">
        <div>
          <Logo variant="dark" className="h-16" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">
            A Pakistani group of companies manufacturing, supplying and exporting chemicals, sports equipment, footwear, garments and surgical instruments.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-white/80">
            {settings.contact.phones.length > 0 && (
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden />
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
                <Mail className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden />
                <a href={`mailto:${settings.contact.email}`} className="break-all hover:text-white">
                  {settings.contact.email}
                </a>
              </li>
            )}
            {settings.contact.offices.slice(0, 2).map((o) => (
              <li key={o.label} className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden />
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
          <ul className="space-y-2.5">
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
          <ul className="space-y-2.5">
            {divisions.map((d) => (
              <li key={d.slug}>
                <Link href={`/divisions/${d.slug}`} className={link}>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Help">
          <p className={heading}>Customer care</p>
          <ul className="space-y-2.5">
            <li><Link href="/contact" className={link}>Contact & quotations</Link></li>
            <li><Link href="/account" className={link}>My account</Link></li>
            <li><Link href="/account/orders" className={link}>Track an order</Link></li>
            <li><Link href="/cart" className={link}>Cart</Link></li>
            <li><Link href="/about" className={link}>About the group</Link></li>
            <li><Link href="/privacy" className={link}>Privacy policy</Link></li>
            <li><Link href="/terms" className={link}>Terms of sale</Link></li>
          </ul>
        </nav>
      </div>
      <div className="relative border-t border-white/15">
        <div className="container-wide flex flex-col gap-2 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.legalName}. All rights reserved.</p>
          <p>Prices in Pakistani Rupees (PKR). Orders are confirmed by our team before dispatch.</p>
        </div>
      </div>
    </footer>
  );
}
