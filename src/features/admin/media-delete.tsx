"use client";

import { Trash2 } from "lucide-react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { deleteMediaAction } from "./catalog-actions";

export function MediaDeleteButton({ id }: { id: string }) {
  const { run } = useAdminAction();
  return (
    <ConfirmDialog
      title="Delete this file?"
      description="The file is removed from storage permanently."
      confirmLabel="Delete"
      onConfirm={() => run(() => deleteMediaAction(id))}
      trigger={<Button variant="ghost" size="icon" aria-label="Delete file"><Trash2 /></Button>}
    />
  );
}
