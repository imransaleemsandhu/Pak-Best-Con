"use client";

import Image from "next/image";
import { Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { uploadStandaloneImageAction } from "@/features/admin/catalog-actions";

/** Image path field with preview + upload. Value is a site path (/images/...) or an uploaded URL. */
export function ImageField({ id, value, onChange, folder }: { id?: string; value: string; onChange: (v: string) => void; folder: "categories" | "content" }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const previewable = /^\/(images|uploads)\/[\w/.-]+\.(webp|png|jpe?g|avif|svg)$/i.test(value) || value.startsWith("http");
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <span className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-mist">
        {value && previewable && <Image src={value} alt="" fill sizes="64px" className="object-cover" unoptimized={value.endsWith(".svg")} />}
      </span>
      <div className="flex min-w-0 flex-1 gap-2">
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/… or upload" />
        {value && (
          <Button type="button" variant="ghost" size="icon" aria-label="Clear image" onClick={() => onChange("")}><X /></Button>
        )}
        <input
          ref={ref}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 5 * 1024 * 1024) return void toast.error("Images must be 5 MB or smaller.");
            setBusy(true);
            const fd = new FormData();
            fd.append("file", f);
            const res = await uploadStandaloneImageAction(folder, fd).catch(() => null);
            setBusy(false);
            if (res?.ok) { onChange(res.data.url); toast.success("Image uploaded."); }
            else toast.error(res && !res.ok ? res.error : "Upload failed.");
          }}
        />
        <Button type="button" variant="secondary" onClick={() => ref.current?.click()} loading={busy}>
          <Upload className="size-4" /> Upload
        </Button>
      </div>
    </div>
  );
}
