import type { ReactNode } from "react";
import { Breadcrumbs } from "./breadcrumbs";

export function ProsePage({ title, href, intro, children }: { title: string; href: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <>
      <section className="border-b border-line bg-mist">
        <div className="container-page py-10 sm:py-14">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href, label: title }]} />
          <h1 className="text-h1 mt-4">{title}</h1>
          {intro && <p className="mt-4 max-w-2xl text-lg text-ink-soft">{intro}</p>}
        </div>
      </section>
      <div className="container-page py-12">
        <div className="max-w-3xl space-y-5 leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">{children}</div>
      </div>
    </>
  );
}
