"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { OrbitImage } from "./product-orbit-scene";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Pinned scroll section with a real-time 3D ring of catalogue photographs (Three.js, loaded only when the section
 * approaches the viewport). Server-rendered copy sits beside it, so the section reads fully without WebGL or
 * JavaScript; until the scene is ready (or when WebGL is unavailable) a static collage of the same photos is shown.
 * Under reduced motion the section is not pinned and the ring renders as a still frame.
 */
export function ProductOrbit({ images, children }: { images: OrbitImage[]; children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    const section = track.current;
    if (!el || !section || images.length < 4) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        if (!webglAvailable()) return;
        void import("./product-orbit-scene").then(({ mountOrbit }) => {
          if (cancelled) return;
          cleanup = mountOrbit(el, images, {
            track: section,
            reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            onReady: () => !cancelled && setReady(true),
          });
        });
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      cleanup?.();
    };
  }, [images]);

  return (
    <section ref={track} className="relative h-[170vh] bg-mist motion-reduce:h-auto lg:h-[220vh]" aria-labelledby="orbit-heading">
      <div className="sticky top-0 h-[100svh] min-h-[36rem] overflow-hidden motion-reduce:static motion-reduce:h-[44rem]">
        <div ref={host} className={cn("absolute inset-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")} />
        {/* Static stand-in: shown before the scene is ready and whenever WebGL is unavailable. */}
        <ul
          aria-hidden
          className={cn(
            "absolute inset-x-0 bottom-8 mx-auto grid max-w-md grid-cols-3 gap-3 px-6 transition-opacity duration-700 lg:inset-y-0 lg:left-auto lg:right-[6%] lg:my-auto lg:h-fit lg:max-w-xl",
            ready && "pointer-events-none opacity-0",
          )}
        >
          {images.slice(0, 6).map((img, i) => (
            <li key={img.src} className={cn("relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] bg-stone", i % 2 === 1 && "translate-y-6")}>
              <Image src={img.src} alt="" fill sizes="12rem" className="object-cover" />
            </li>
          ))}
        </ul>
        <div className="pointer-events-none relative z-10 h-full bg-[linear-gradient(180deg,var(--color-mist)_30%,transparent_55%)] lg:bg-[linear-gradient(90deg,var(--color-mist)_32%,transparent_58%)]">
          <div className="container-wide flex h-full flex-col pt-[calc(var(--header-h)+2rem)] lg:justify-center lg:pt-0">
            <div className="pointer-events-auto max-w-md">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
