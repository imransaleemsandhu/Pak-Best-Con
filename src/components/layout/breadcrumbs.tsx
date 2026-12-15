import Link from "next/link";
import { absoluteUrl, cn } from "@/lib/utils";

/**
 * Visual breadcrumbs + BreadcrumbList structured data. The last item is the current page.
 * Quiet sentence-case trail separated by slashes; `tone="dark"` for night banners.
 */
export function Breadcrumbs({ items, tone = "light", className }: { items: { href: string; label: string }[]; tone?: "light" | "dark"; className?: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, item: absoluteUrl(it.href) })),
  };
  const dark = tone === "dark";
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ol className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", dark ? "text-night-muted" : "text-muted")}>
        {items.map((it, i) => (
          <li key={it.href} className="flex min-w-0 items-center gap-2">
            {i > 0 && (
              <span aria-hidden className={dark ? "text-white/40" : "text-muted"}>
                /
              </span>
            )}
            {i === items.length - 1 ? (
              <span aria-current="page" className={cn("truncate", dark ? "text-night-muted" : "text-muted")}>
                {it.label}
              </span>
            ) : (
              <Link href={it.href} className={cn("inline-flex min-h-6 items-center transition-colors", dark ? "hover:text-signal" : "hover:text-brand")}>
                {it.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
