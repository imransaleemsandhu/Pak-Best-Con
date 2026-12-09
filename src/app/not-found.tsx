import Image from "next/image";
import Link from "next/link";
import { NotFoundContent } from "@/components/layout/not-found-content";
import { SITE } from "@/config/site";

export default function NotFound() {
  return (
    <>
      <header className="border-b border-line">
        <div className="container-wide flex h-[var(--header-h)] items-center">
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src={SITE.logo} alt={SITE.name} width={232} height={40} className="h-9 w-auto" />
          </Link>
        </div>
      </header>
      <main>
        <NotFoundContent />
      </main>
    </>
  );
}
