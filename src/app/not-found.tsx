import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { NotFoundContent } from "@/components/layout/not-found-content";
import { SITE } from "@/config/site";

export default function NotFound() {
  return (
    <>
      <header className="border-b border-line">
        <div className="container-wide flex h-[var(--header-h)] items-center">
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Logo decorative variant="compact" className="h-11 sm:h-14" />
          </Link>
        </div>
      </header>
      <main data-storefront>
        <NotFoundContent />
      </main>
    </>
  );
}
