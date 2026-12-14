import type { ReactNode } from "react";
import { PageBanner } from "./page-banner";

export function ProsePage({ title, href, intro, children }: { title: string; href: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageBanner title={title} crumbs={[{ href: "/", label: "Home" }, { href, label: title }]} intro={intro} />
      <div className="container-page py-12">
        <div className="max-w-3xl space-y-5 leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">{children}</div>
      </div>
    </>
  );
}
