import Image from "next/image";
import type { ReactNode } from "react";
import { THEME_IMAGES } from "@/config/theme-images";
import { PageBanner } from "./page-banner";

/**
 * Theme sign-in layout: the page hero, then a two-column .auth-wrap — the form in a hairline card beside a photograph
 * of the group's products (the photo panel is hidden below the lg breakpoint).
 */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <PageBanner title={title} crumbs={[{ href: "/", label: "Home" }, { href: "/account", label: "Account" }]} intro={description} />
      <div className="container-wide section-y-sm">
        <div className="mx-auto grid max-w-[62.5rem] items-stretch gap-10 lg:grid-cols-2">
          <div className="border border-line p-[clamp(1.375rem,3vw,2.25rem)]">
            {children}
            {footer && <div className="mt-6 border-t border-line pt-5 text-center text-[0.9375rem] text-ink-soft">{footer}</div>}
          </div>
          <div className="relative hidden min-h-[30rem] overflow-hidden bg-tile lg:block">
            <Image src={THEME_IMAGES.authPanel.src} alt="" fill sizes="(min-width: 1024px) 500px, 0px" className="object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-white/92 p-7">
              <p className="text-xl font-semibold leading-snug text-ink">One account for every PakBestCon company.</p>
              <p className="mt-2 text-[0.9375rem] text-ink-soft">Follow your orders, keep a wishlist and saved addresses, and send quotation requests faster.</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
