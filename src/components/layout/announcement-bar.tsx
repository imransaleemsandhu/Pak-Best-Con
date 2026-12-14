import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function AnnouncementBar({ text, linkLabel, linkHref }: { text: string; linkLabel: string; linkHref: string }) {
  const safeHref = /^\/(?![/\\])/.test(linkHref) ? linkHref : null; // only internal links from settings
  return (
    <div className="border-b border-night-line bg-night text-white">
      <div className="container-wide flex min-h-9 flex-wrap items-center justify-center gap-x-3 gap-y-0.5 py-1.5 text-center text-[0.8125rem]">
        <span className="text-white/85">{text}</span>
        {safeHref && linkLabel && (
          <Link href={safeHref} className="inline-flex items-center gap-1 font-semibold text-signal underline-offset-4 hover:underline">
            {linkLabel} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
