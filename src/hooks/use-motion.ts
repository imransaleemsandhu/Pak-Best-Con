"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { MEDIA, MOTION } from "@/config/motion";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(MEDIA.reducedMotion);
}

/**
 * Reveal-on-scroll without hiding above-the-fold content: elements already in view are left alone;
 * elements below the fold get `reveal-pending` and animate in once (IntersectionObserver, no scroll listeners).
 */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia(MEDIA.reducedMotion).matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.classList.add("reveal-pending");
    // Arm transitions on the next frame so the hidden state applies without animating.
    const raf = requestAnimationFrame(() => el.classList.add("reveal-armed"));
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.remove("reveal-pending");
          io.disconnect();
        }
      },
      { threshold: MOTION.revealThreshold, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.classList.remove("reveal-pending");
    };
  }, []);
  return ref;
}

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}
