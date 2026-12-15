"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MOTION } from "@/config/motion";
import type { HeroSlideImage } from "@/config/theme-images";
import { useMotionPaused } from "@/hooks/use-motion-pause";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  text: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  image: HeroSlideImage;
}

/**
 * Theme hero carousel: cross-fading slides tinted to their photograph, staggered copy and a slow zoom. Autoplay every
 * 6 s stops while the pointer is over it, while it holds keyboard focus, when the visitor paused moving content (top
 * bar) and under prefers-reduced-motion. Dots (tabs), arrows, swipe and arrow keys move between slides. Only the
 * first slide's photograph is loaded eagerly (it is the LCP element).
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);
  const paused = useMotionPaused();
  const touchX = useRef<number | null>(null);
  const count = slides.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (count < 2 || hold || paused || reduced) return;
    const t = setTimeout(() => go(index + 1), MOTION.heroIntervalMs);
    return () => clearTimeout(t);
  }, [index, count, hold, paused, reduced, go]);

  const pad = (n: number) => String(n).padStart(2, "0");
  const current = slides[index] ?? slides[0];
  if (!current) return null;

  return (
    <section
      className="hero relative overflow-hidden"
      style={{ "--slide-bg": current.image.tint } as React.CSSProperties}
      aria-roledescription="carousel"
      aria-label="Featured departments"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div className="hero-track">
        {slides.map((s, i) => {
          const Heading = i === 0 ? "h1" : "h2";
          const active = i === index;
          return (
            <div
              key={s.primary.href + i}
              id={`hero-slide-${i}`}
              className="hero-slide"
              data-active={active}
              role="tabpanel"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!active}
              inert={!active}
            >
              <div className="hero-copy">
                <p className="eyebrow">{s.eyebrow}</p>
                {/* Short theme-style headlines use the display size; a long admin headline steps down so the slide never overflows. */}
                <Heading className={s.title.length > 34 ? "max-w-[18ch] text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.05]" : "text-display max-w-[13ch]"}>{s.title}</Heading>
                <p className="text-lead max-w-[30rem]">{s.text}</p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg">
                    <Link href={s.primary.href}>{s.primary.label}</Link>
                  </Button>
                  {s.secondary && (
                    <Button asChild size="lg" variant="secondary">
                      <Link href={s.secondary.href}>{s.secondary.label}</Link>
                    </Button>
                  )}
                </div>
              </div>
              <div className="hero-media">
                <Image
                  src={s.image.src}
                  alt={s.image.alt}
                  fill
                  priority={i === 0}
                  loading={i === 0 ? undefined : "lazy"}
                  sizes="(min-width: 1025px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-[3] sm:bottom-[2.125rem]">
          <div className="container-wide flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 bg-white/80 px-3 lg:bg-transparent lg:px-0">
              <div role="tablist" aria-label="Choose slide" className="flex items-center gap-2.5">
                {slides.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    className="hero-dot"
                    aria-selected={i === index}
                    aria-controls={`hero-slide-${i}`}
                    aria-label={`Slide ${i + 1}: ${s.eyebrow}`}
                    onClick={() => go(i)}
                  />
                ))}
              </div>
              <span className="ml-3.5 text-sm text-ink-soft tabular" aria-hidden>
                <b className="font-semibold text-ink">{pad(index + 1)}</b> / {pad(count)}
              </span>
            </div>
            <div className="hidden gap-2 sm:flex">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="flex size-[3.375rem] items-center justify-center rounded-full border border-ink bg-white text-ink transition-colors duration-300 hover:bg-ink hover:text-white">
                <ChevronLeft className="size-5" strokeWidth={1.7} aria-hidden />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="flex size-[3.375rem] items-center justify-center rounded-full border border-ink bg-ink text-white transition-colors duration-300 hover:bg-brand hover:border-brand">
                <ChevronRight className="size-5" strokeWidth={1.7} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
