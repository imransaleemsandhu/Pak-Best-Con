import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotFoundContent() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center sm:py-32">
      <p className="eyebrow">Error 404</p>
      <h1 className="text-h1 mt-3">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-ink-soft">The link may be out of date, or the product is no longer listed. Try the catalogue or search for what you need.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/shop">Browse products</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">Go to homepage</Link>
        </Button>
      </div>
    </div>
  );
}
