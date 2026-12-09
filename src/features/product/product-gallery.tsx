"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ProductImageFallback } from "@/components/products/product-image-fallback";
import { cn } from "@/lib/utils";
import type { ImageView } from "@/services/catalog/queries";

/** Image gallery: thumbnails, arrow-key navigation, swipe-friendly buttons, and an enlarge dialog. */
export function ProductGallery({ images, name, accent, categoryName }: { images: ImageView[]; name: string; accent: string; categoryName: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const count = images.length;
  const current = images[index];
  const step = (d: number) => setIndex((i) => (i + d + count) % count);

  if (!current) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-xl)] border border-line">
        <ProductImageFallback name={name} accent={accent} label={categoryName} />
      </div>
    );
  }

  return (
    <div
      className={cn("flex flex-col gap-3", count > 1 && "md:grid md:grid-cols-[5rem_minmax(0,1fr)] md:items-start")}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <div className="group relative aspect-square w-full overflow-hidden md:order-2 md:col-start-2 md:row-start-1 rounded-[var(--radius-xl)] border border-line bg-mist">
        {images.map((img, i) => (
          <Image
            key={img.url}
            src={img.url}
            alt={img.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 600px, 100vw"
            className={cn("object-contain p-6 transition-opacity duration-300 motion-reduce:transition-none", i === index ? "opacity-100" : "pointer-events-none opacity-0")}
            aria-hidden={i !== index}
          />
        ))}
        <button type="button" onClick={() => setZoom(true)} className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-xs hover:bg-white" aria-label="Enlarge image">
          <Expand className="size-4" />
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} className="absolute left-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-xs hover:bg-white" aria-label="Previous image">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => step(1)} className="absolute right-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-xs hover:bg-white" aria-label="Next image">
              <ChevronRight className="size-5" />
            </button>
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-2.5 py-0.5 text-xs font-medium text-white tabular" aria-live="polite">
              {index + 1} / {count}
            </p>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="scrollbar-none flex gap-2 overflow-x-auto md:order-1 md:col-start-1 md:row-start-1 md:flex-col md:overflow-visible" aria-label="Product images">
          {images.map((img, i) => (
            <li key={img.url} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={cn("relative block size-16 overflow-hidden rounded-[var(--radius-sm)] border-2 bg-mist transition-colors md:size-20", i === index ? "border-brand" : "border-transparent hover:border-line-strong")}
              >
                <Image src={img.url} alt="" fill sizes="80px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent title={name} hideTitle size="lg" className="p-2 sm:p-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-md)] bg-mist">
            <Image src={current.url} alt={current.alt} fill sizes="(min-width: 768px) 720px, 100vw" className="object-contain" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
