import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Theme 404 (.nf): an oversized "404" with the accent zero, a short message and two ways on. */
export function NotFoundContent() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center gap-[1.125rem] py-16 text-center">
      <p aria-hidden className="text-[clamp(7.5rem,22vw,16.25rem)] font-bold leading-[0.9] tracking-[-0.06em] text-ink">
        4<span className="text-accent">0</span>4
      </p>
      <h1 className="text-h2">This page went missing.</h1>
      <p className="text-lead max-w-md">The link may be out of date, or the product is no longer listed. Try the shop or search for what you need.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/shop">Go to shop</Link>
        </Button>
      </div>
    </div>
  );
}
