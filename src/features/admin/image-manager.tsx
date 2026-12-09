"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { removeProductImageAction, reorderProductImagesAction, replaceProductImageAction, updateImageAltAction, uploadProductImagesAction } from "./catalog-actions";

export interface ManagedImage {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_BYTES = 5 * 1024 * 1024;

export function ImageManager({ productId, images }: { productId: string; images: ManagedImage[] }) {
  const { run, pending } = useAdminAction();
  const router = useRouter();
  const [progress, setProgress] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  const upload = async (files: File[]) => {
    const valid = files.filter((f) => {
      if (!ACCEPT.split(",").includes(f.type)) return toast.error(`${f.name}: only JPEG, PNG, WebP or AVIF.`), false;
      if (f.size > MAX_BYTES) return toast.error(`${f.name}: larger than 5 MB.`), false;
      return true;
    });
    if (!valid.length) return;
    let done = 0;
    // One file per request keeps each request under the server-action size limit.
    for (const f of valid) {
      setProgress(`Uploading ${done + 1} of ${valid.length}…`);
      const fd = new FormData();
      fd.append("files", f);
      const res = await run(() => uploadProductImagesAction(productId, fd), { success: "", refresh: false });
      if (!res.ok) break;
      done++;
    }
    setProgress(null);
    if (done) {
      toast.success(`${done} image${done === 1 ? "" : "s"} uploaded.`);
      router.refresh();
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const ids = images.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d]!, ids[i]!];
    run(() => reorderProductImagesAction(productId, ids), { success: "Order saved." });
  };

  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
      <h2 className="font-semibold">Images</h2>
      <p className="mt-0.5 text-sm text-muted">The first image is the main product image. Use photos of this exact product only. JPEG, PNG, WebP or AVIF up to 5 MB — images are re-encoded and metadata is removed.</p>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); upload([...e.dataTransfer.files]); }}
        className={`mt-4 flex flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border-2 border-dashed p-6 text-center transition-colors ${dragOver ? "border-brand bg-brand-50" : "border-line-strong bg-mist/50"}`}
      >
        <ImagePlus className="size-7 text-muted" aria-hidden />
        <p className="text-sm">{progress ?? "Drag images here, or"}</p>
        <input ref={fileRef} type="file" accept={ACCEPT} multiple className="sr-only" id="product-image-upload" onChange={(e) => { upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
        <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={Boolean(progress)}>
          <Upload className="size-4" /> Choose images
        </Button>
      </div>
      <input
        ref={replaceRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f || !replaceTarget.current) return;
          if (f.size > MAX_BYTES) return void toast.error("Images must be 5 MB or smaller.");
          const fd = new FormData();
          fd.append("file", f);
          run(() => replaceProductImageAction(replaceTarget.current!, fd));
        }}
      />

      {images.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No images yet — the store shows a neutral placeholder until one is added.</p>
      ) : (
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-[var(--radius-md)] border border-line">
              <div className="relative aspect-[4/3] bg-mist">
                <Image src={img.url} alt={img.alt} fill sizes="(min-width:1280px) 20vw, (min-width:640px) 40vw, 90vw" className="object-contain p-2" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-[2px] bg-ink px-2 py-0.5 text-xs font-semibold text-white">Main</span>}
              </div>
              <div className="space-y-2 p-3">
                <AltEditor id={img.id} alt={img.alt} />
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <div className="flex">
                    <Button type="button" variant="ghost" size="icon" aria-label="Move earlier" disabled={i === 0 || pending} onClick={() => move(i, -1)}><ArrowUp /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Move later" disabled={i === images.length - 1 || pending} onClick={() => move(i, 1)}><ArrowDown /></Button>
                  </div>
                  <div className="flex">
                    <Button type="button" variant="ghost" size="sm" onClick={() => { replaceTarget.current = img.id; replaceRef.current?.click(); }}>
                      <RefreshCw className="size-4" /> Replace
                    </Button>
                    <ConfirmDialog
                      title="Remove this image?"
                      description="The image is removed from the product. The file is deleted if nothing else uses it."
                      confirmLabel="Remove"
                      onConfirm={() => run(() => removeProductImageAction(img.id))}
                      trigger={<Button type="button" variant="ghost" size="icon" aria-label="Remove image"><Trash2 /></Button>}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AltEditor({ id, alt }: { id: string; alt: string }) {
  const { run, pending } = useAdminAction();
  const [value, setValue] = useState(alt);
  return (
    <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (value.trim() && value !== alt) run(() => updateImageAltAction(id, value)); }}>
      <Input aria-label="Alt text" value={value} onChange={(e) => setValue(e.target.value)} maxLength={160} className="h-9 text-sm" />
      <Button type="submit" size="sm" variant="secondary" disabled={pending || !value.trim() || value === alt}>Save</Button>
    </form>
  );
}
