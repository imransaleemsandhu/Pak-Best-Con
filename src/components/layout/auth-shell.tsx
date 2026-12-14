import Image from "next/image";
import type { ReactNode } from "react";

/** Two-column auth layout: form card + brand panel (panel hidden on small screens). */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-wide grid min-h-[calc(100dvh-var(--header-h))] items-center gap-10 py-10 lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-h1">{title}</h1>
        {description && <p className="mt-3 text-ink-soft">{description}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
      </div>
      <div className="relative hidden h-full min-h-[32rem] overflow-hidden rounded-[var(--radius-xl)] bg-night lg:block">
        <Image src="/images/editorial/hero-still-life.webp" alt="" fill sizes="45vw" className="object-cover" />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/30 to-transparent" />
        <div className="absolute inset-x-10 bottom-10 text-white">
          <p className="text-2xl font-semibold leading-tight tracking-[-0.02em]">
            One account for every PakBestCon company.
          </p>
          <p className="mt-3 max-w-sm text-white/70">Track orders, save a wishlist and addresses, and request quotations faster.</p>
        </div>
      </div>
    </div>
  );
}
