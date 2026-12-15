import type { ReactNode } from "react";
import { PageBanner } from "./page-banner";

export function ProsePage({ title, href, intro, children }: { title: string; href: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageBanner title={title} crumbs={[{ href: "/", label: "Home" }, { href, label: title }]} intro={intro} />
      <div className="container-page section-y-sm">
        <div className="max-w-[51.25rem] space-y-5 text-[1.0625rem] leading-relaxed text-ink-soft [&_h2]:mt-11 [&_h2]:text-h3 [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">{children}</div>
      </div>
    </>
  );
}
