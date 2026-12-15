"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ProductImageFallback } from "@/components/products/product-image-fallback";
import { cn } from "@/lib/utils";
import type { ImageView } from "@/services/catalog/queries";

/** Catalogue line drawings (white plates) are shown whole; photographs fill the 4:5 frame like the theme. */
const isDrawing = (url: string) => url.includes("/images/surgical/");

/**
 * Theme gallery: an 88px column of 4:5 thumbnails beside a 4:5 main image (thumbnails underneath on small screens).
 * Clicking the main image zooms it 1.8× around the pointer (theme .main-img.zoom); the enlarge button opens the whole
 * photograph in a dialog for keyboard and touch users. Arrow keys step through the images.
 */
export function ProductGallery({ images, name, accent, categoryName }: { images: ImageView[]; name: string; accent: string; categoryName: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pointerZoom, setPointerZoom] = useState(false);
  const count = images.length;
  const current = images[index];
  const step = (d: number) => {
    setPointerZoom(false);
    setIndex((i) => (i + d + count) % count);
  };

  if (!current) {
    return (
      <div className="relative aspect-[4/5] overflow-hidden bg-tile">
        <ProductImageFallback name={name} accent={accent} label={categoryName} />
      </div>
    );
  }

  return (
    <div
      className={cn("flex min-w-0 flex-col gap-3.5 lg:sticky lg:top-[calc(var(--header-h)+1.25rem)]", count > 1 && "md:grid md:grid-cols-[5.5rem_minmax(0,1fr)] md:items-start")}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <div
        className={cn("group relative aspect-[4/5] w-full overflow-hidden bg-tile md:order-2 md:col-start-2 md:row-start-1", pointerZoom ? "cursor-zoom-out" : "cursor-zoom-in")}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
          e.currentTarget.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
          setPointerZoom((z) => !z);
        }}
        onMouseMove={(e) => {
          if (!pointerZoom) return;
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
          e.currentTarget.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
        }}
        onMouseLeave={() => setPointerZoom(false)}
      >
        {images.map((img, i) => (
          <Image
            key={img.url}
            src={img.url}
            alt={img.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 1360px) 620px, (min-width: 1024px) 46vw, 100vw"
            className={cn(
              "origin-[var(--zx,50%)_var(--zy,50%)] transition-[opacity,transform] duration-[400ms] motion-reduce:transition-none",
              isDrawing(img.url) ? "object-contain p-8 mix-blend-multiply" : "object-cover",
              i === index ? "opacity-100" : "pointer-events-none opacity-0",
              i === index && pointerZoom && "scale-[1.8]",
            )}
            aria-hidden={i !== index}
          />
        ))}
        <button type="button" onClick={() => setZoom(true)} className="absolute right-3.5 top-3.5 inline-flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-[0_6px_18px_rgb(0_0_0/0.08)] hover:bg-ink hover:text-white" aria-label="Enlarge image">
          <Expand className="size-4" />
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} className="absolute left-3.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink hover:bg-ink hover:text-white md:hidden" aria-label="Previous image">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => step(1)} className="absolute right-3.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink hover:bg-ink hover:text-white md:hidden" aria-label="Next image">
              <ChevronRight className="size-5" />
            </button>
            <p className="absolute bottom-3.5 left-3.5 bg-white px-2.5 py-1 text-xs font-medium text-ink tabular" aria-live="polite">
              {index + 1} / {count}
            </p>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="scrollbar-none flex gap-2.5 overflow-x-auto md:order-1 md:grid md:col-start-1 md:row-start-1 md:h-0 md:min-h-full md:auto-rows-max md:grid-cols-1 md:overflow-y-auto md:overscroll-contain" aria-label="Product images">
          {images.map((img, i) => (
            <li key={img.url} className="w-[4.5rem] shrink-0 md:w-auto md:min-w-0">
              <button
                type="button"
                onClick={() => {
                  setPointerZoom(false);
                  setIndex(i);
                }}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={cn("relative block aspect-[4/5] w-full overflow-hidden border-[1.5px] bg-tile transition-colors", i === index ? "border-ink" : "border-transparent hover:border-line-strong")}
              >
                <Image src={img.url} alt="" fill sizes="88px" className={isDrawing(img.url) ? "object-contain p-1.5 mix-blend-multiply" : "object-cover"} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent title={name} hideTitle size="lg" className="p-2 sm:p-3">
          <div className="relative aspect-square w-full overflow-hidden bg-tile">
            <Image src={current.url} alt={current.alt} fill sizes="(min-width: 768px) 720px, 100vw" className="object-contain" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
