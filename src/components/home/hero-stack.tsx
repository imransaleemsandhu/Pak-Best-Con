"use client";

import Image from "next/image";
import { useTilt } from "@/hooks/use-motion";

const CARDS = [
  { src: "/images/padel/racket-lime-with-cover.webp", alt: "Carbon padel racket with protective cover", label: "Padel", tone: "#1F4FE0" },
  { src: "/images/footwear/tassel-loafer-black.webp", alt: "Black leather tassel loafers", label: "Footwear", tone: "#9A4A22" },
  { src: "/images/chemicals/gibberellic-acid.webp", alt: "Gibberellic acid plant growth regulator illustration", label: "Agri-chemicals", tone: "#2E8B3E" },
  { src: "/images/surgical/general-instruments.webp", alt: "IS Sandhu general surgical instruments", label: "Surgical instruments", tone: "#0E7C86" },
] as const;

/**
 * Layered product composition with real depth (CSS 3D). Pointer tilt only on fine-pointer devices;
 * touch devices and reduced-motion users get the same composition, static. No WebGL needed.
 */
export function HeroStack() {
  const ref = useTilt<HTMLDivElement>(6);
  return (
    <div className="relative mx-auto w-full max-w-[34rem] [perspective:1400px] lg:max-w-none">
      <div ref={ref} className="tilt-surface relative grid aspect-[5/4] grid-cols-6 grid-rows-6 gap-3 sm:gap-4">
        {/* Main tile */}
        <figure className="relative col-span-4 row-span-4 overflow-hidden rounded-[var(--radius-xl)] border border-line bg-white shadow-lift">
          <Image src={CARDS[0].src} alt={CARDS[0].alt} fill priority sizes="(min-width: 1024px) 420px, 66vw" className="object-contain p-5" />
          <figcaption className="absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{CARDS[0].label}</figcaption>
        </figure>
        {/* Right column — lifted toward the viewer */}
        <figure className="depth-1 relative col-span-2 row-span-3 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-lift">
          <Image src={CARDS[1].src} alt={CARDS[1].alt} fill sizes="(min-width: 1024px) 220px, 33vw" className="object-cover" />
          <figcaption className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-ink">{CARDS[1].label}</figcaption>
        </figure>
        <figure className="depth-2 relative col-span-2 row-span-3 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-[#f4f8f2] shadow-lift">
          <Image src={CARDS[2].src} alt={CARDS[2].alt} fill sizes="(min-width: 1024px) 220px, 33vw" className="object-cover" />
          <figcaption className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-ink">{CARDS[2].label}</figcaption>
        </figure>
        {/* Bottom band */}
        <figure className="depth-1 relative col-span-4 row-span-2 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-lift">
          <Image src={CARDS[3].src} alt={CARDS[3].alt} fill sizes="(min-width: 1024px) 420px, 66vw" className="object-cover" />
          <figcaption className="absolute bottom-2 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-ink">{CARDS[3].label}</figcaption>
        </figure>
      </div>
    </div>
  );
}
