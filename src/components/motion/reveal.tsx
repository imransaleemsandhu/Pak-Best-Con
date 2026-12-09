"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { useReveal, useTilt } from "@/hooks/use-motion";
import { cn } from "@/lib/utils";

/** Section/card reveal. Content is always rendered and visible without JS. */
export function Reveal({ children, className, index = 0, as: Tag = "div" }: { children: ReactNode; className?: string; index?: number; as?: ElementType }) {
  const ref = useReveal<HTMLElement>();
  return (
    <Tag ref={ref} className={className} style={{ "--reveal-index": index } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Subtle pointer tilt wrapper (desktop pointers only; static elsewhere). */
export function TiltCard({ children, className, maxDeg }: { children: ReactNode; className?: string; maxDeg?: number }) {
  const ref = useTilt<HTMLDivElement>(maxDeg);
  return (
    <div ref={ref} className={cn("tilt-surface", className)}>
      {children}
    </div>
  );
}
