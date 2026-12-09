"use client";

import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menu";
import { toast } from "@/components/ui/toast";
import { deleteProductAction, setProductFeaturedAction, setProductStatusAction } from "./catalog-actions";

export function ProductRowActions({ id, slug, status, isFeatured }: { id: string; slug: string; status: "DRAFT" | "ACTIVE" | "ARCHIVED"; isFeatured: boolean }) {
  const { run } = useAdminAction();
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Product actions">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem asChild><Link href={`/admin/products/${id}`}>Edit</Link></DropdownMenuItem>
          {status === "ACTIVE" && <DropdownMenuItem asChild><a href={`/product/${slug}`} target="_blank" rel="noopener">View in store</a></DropdownMenuItem>}
          <DropdownMenuSeparator />
          {status !== "ACTIVE" && <DropdownMenuItem onSelect={() => run(() => setProductStatusAction(id, "ACTIVE"))}>Publish</DropdownMenuItem>}
          {status === "ACTIVE" && <DropdownMenuItem onSelect={() => run(() => setProductStatusAction(id, "DRAFT"))}>Unpublish (draft)</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => run(() => setProductFeaturedAction(id, !isFeatured), { success: isFeatured ? "Removed from featured." : "Marked as featured." })}>{isFeatured ? "Remove from featured" : "Mark as featured"}</DropdownMenuItem>
          {status !== "ARCHIVED" && <DropdownMenuItem onSelect={() => run(() => setProductStatusAction(id, "ARCHIVED"))}>Archive</DropdownMenuItem>}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-danger data-[highlighted]:text-danger" onSelect={() => setConfirmDelete(true)}>Delete…</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this product?"
        description="Products that appear in past orders are archived instead, so order history stays intact. Otherwise the product, its variants and stock history are removed permanently."
        confirmLabel="Delete"
        onConfirm={async () => {
          const res = await run(() => deleteProductAction(id), { success: "" });
          if (res.ok) toast.success(res.data.result === "archived" ? "Product has orders — archived instead." : "Product deleted.");
        }}
      />
    </>
  );
}
