"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { useReveal } from "@/hooks/use-motion";

/** Section/card reveal. Content is always rendered and visible without JS. */
export function Reveal({ children, className, index = 0, as: Tag = "div" }: { children: ReactNode; className?: string; index?: number; as?: ElementType }) {
  const ref = useReveal<HTMLElement>();
  return (
    <Tag ref={ref} className={className} style={{ "--reveal-index": index } as CSSProperties}>
      {children}
    </Tag>
  );
}

