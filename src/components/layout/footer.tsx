import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { SITE } from "@/config/site";
import type { Settings } from "@/services/settings";
import type { NavDepartment, NavDivision } from "./nav-types";

export function Footer({ settings, divisions, departments }: { settings: Settings; divisions: NavDivision[]; departments: NavDepartment[] }) {
  const year = new Date().getFullYear();
  const heading = "mb-4 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-signal";
  const link = "text-sm text-white/75 transition-colors hover:text-white";
  return (
    <footer className="relative mt-24 overflow-hidden bg-brand-deep text-white">
      {/* Quotation call to action */}
      <div className="container-wide relative pt-12 sm:pt-16">
        <div className="relative flex flex-col gap-6 border-b border-white/15 pb-12 sm:pb-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="relative max-w-3xl">
            <p className="font-mono text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-signal">Bulk, export and private label</p>
            <p className="mt-3 text-[clamp(1.75rem,1.2rem+2.2vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.04em]">
              Need a quotation for <span className="serif-accent text-signal">larger quantities?</span>
            </p>
          </div>
          <Link
            href="/contact"
            className="relative inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-[var(--radius-md)] bg-white px-6 font-medium text-ink transition-colors hover:bg-brand-soft lg:self-auto"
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
