import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable, Panel } from "@/components/admin/ui";
import { Badge, Pagination } from "@/components/ui/misc";
import { enumOf, hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { StockAdjustButton } from "@/features/admin/stock-adjust";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatDate } from "@/lib/utils";
import { listInventory, listMovements } from "@/services/admin/inventory";

export const metadata: Metadata = { title: "Inventory" };

const REASON = { INITIAL: "Opening stock", ADJUSTMENT: "Adjustment", ORDER: "Order", CANCEL_RESTOCK: "Cancelled order", RETURN: "Return" } as const;

export default async function InventoryPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("inventory:write");
  const sp = await searchParams;
  const [{ items, total, page, pageCount }, movements] = await Promise.all([
    listInventory({ q: one(sp, "q"), filter: enumOf(sp, "filter", ["low", "out"] as const), page: pageOf(sp) }),
    listMovements(undefined, 25),
  ]);
  return (
    <>
      <AdminPageHeader title="Inventory" description={`${total} tracked variant${total === 1 ? "" : "s"}. Orders reserve stock atomically at checkout; cancellations before shipping return it.`} />
      <FilterBar searchPlaceholder="SKU, variant or product" fields={[{ kind: "select", name: "filter", label: "Stock levels", options: [{ value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }] }]} />
      <DataTable
        rows={items}
        rowKey={(v) => v.id}
        empty="No variants match."
        mobileTitle={(v) => <Link href={`/admin/products/${v.product.id}`} className="text-brand hover:underline">{v.product.name}</Link>}
        columns={[
          { header: "Product", hideOnMobile: true, cell: (v) => <Link href={`/admin/products/${v.product.id}`} className="font-medium hover:text-brand hover:underline">{v.product.name}</Link> },
          { header: "Variant", cell: (v) => v.label },
          { header: "SKU", cell: (v) => <code className="text-xs">{v.sku}</code> },
          {
            header: "Stock",
            className: "tabular",
            cell: (v) => (
              <span className="inline-flex items-center gap-2">
                <strong>{v.stockQuantity}</strong>
                {v.stockQuantity <= 0 ? <Badge tone="danger">Out</Badge> : v.stockQuantity <= v.lowStockThreshold ? <Badge tone="warning">Low</Badge> : null}
              </span>
            ),
          },
          { header: "Alert at", className: "tabular", hideOnMobile: true, cell: (v) => v.lowStockThreshold },
          { header: "Action", className: "text-right", cell: (v) => <StockAdjustButton variantId={v.id} sku={v.sku} current={v.stockQuantity} /> },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => hrefWith("/admin/inventory", sp, { page: n })} />

      <Panel title="Recent stock movements" className="mt-8">
        {movements.length === 0 ? (
          <p className="text-sm text-muted">No movements yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                <span className="min-w-0">
                  <strong className={m.delta > 0 ? "text-success" : "text-danger"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</strong>{" "}
                  {m.variant.product.name} · <code className="text-xs">{m.variant.sku}</code>
                  <span className="text-muted"> → {m.balance}</span>
                </span>
                <span className="text-xs text-muted">
                  {REASON[m.reason]}{m.reference ? ` ${m.reference}` : ""}{m.note ? ` — ${m.note}` : ""} · {m.actor?.name ?? "System"} · {formatDate(m.createdAt, true)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
