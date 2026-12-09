import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/ui";
import { Badge, Pagination } from "@/components/ui/misc";
import { MediaDeleteButton } from "@/features/admin/media-delete";
import { pageOf, type SP } from "@/features/admin/params";
import { requireStaffPage } from "@/lib/auth/guards";
import { listMedia } from "@/services/admin/media";

export const metadata: Metadata = { title: "Media" };

const kb = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

export default async function MediaPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("media:write");
  const { items, total, page, pageCount } = await listMedia(pageOf(await searchParams));
  return (
    <>
      <AdminPageHeader title="Media library" description={`${total} file${total === 1 ? "" : "s"}. Upload product images from the product page; category and company images from their forms.`} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {items.map((m) => {
          const used = m.images.length;
          return (
            <li key={m.id} className="overflow-hidden rounded-[var(--radius-md)] border border-line bg-white">
              <div className="relative aspect-square bg-mist">
                <Image src={m.url} alt={m.alt ?? ""} fill sizes="(min-width:1536px) 15vw, (min-width:1024px) 22vw, (min-width:640px) 30vw, 45vw" className="object-contain p-2" />
              </div>
              <div className="space-y-1 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-muted tabular">{m.width}×{m.height} · {kb(m.bytes)}</span>
                  {m.driver !== "STATIC" && used === 0 && <MediaDeleteButton id={m.id} />}
                </div>
                <div className="flex flex-wrap gap-1">
                  {m.driver === "STATIC" && <Badge>Bundled</Badge>}
                  {used === 0 ? <Badge tone="warning">Unused</Badge> : <Link href={`/admin/products/${m.images[0]!.product.id}`} className="line-clamp-1 font-medium text-brand hover:underline">{m.images[0]!.product.name}{used > 1 ? ` +${used - 1}` : ""}</Link>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => (n === 1 ? "/admin/media" : `/admin/media?page=${n}`)} />
    </>
  );
}
