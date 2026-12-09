import Image from "next/image";
import type { ReactNode } from "react";

/** Two-column auth layout: form card + brand panel (panel hidden on small screens). */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-wide grid min-h-[calc(100dvh-var(--header-h))] items-center gap-10 py-10 lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-h1">{title}</h1>
        {description && <p className="mt-3 text-ink-soft">{description}</p>}
        <div className="mt-8 rounded-[var(--radius-lg)] border border-line bg-white p-6 shadow-card sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
      </div>
      <div className="relative hidden h-full min-h-[32rem] overflow-hidden rounded-[var(--radius-xl)] bg-ink lg:block">
        <div className="absolute inset-0 bg-grid opacity-25" aria-hidden />
        <div className="absolute -right-20 -top-20 size-96 rounded-full bg-brand/40 blur-3xl" aria-hidden />
        <div className="absolute inset-x-10 bottom-10 text-white">
          <Image src="/images/brand/logo/pakbestcon-symbol-on-dark.svg" alt="" width={56} height={56} className="size-14" />
          <p className="mt-6 font-display text-3xl font-semibold leading-tight">One account for every PakBestCon company.</p>
          <p className="mt-3 max-w-sm text-white/70">Track orders, save favourites and addresses, and request quotations faster.</p>
        </div>
      </div>
    </div>
  );
}
