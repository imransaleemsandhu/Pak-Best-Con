import type { ElementType, ReactNode } from "react";

/**
 * Theme scroll reveal (`data-reveal`): the element fades up when it enters the viewport. Driven by the inline
 * MOTION_INIT_SCRIPT (src/config/motion.ts) — no client JavaScript here, and content stays visible without it.
 * `index` staggers siblings by 80 ms (capped at 6, as in the theme); without it the script uses the DOM position.
 * The script sets data-reveal-d / data-reveal-state before React hydrates, so suppressHydrationWarning covers this
 * element's own attributes (children are still checked).
 */
export function Reveal({ children, className, index, as: Tag = "div" }: { children: ReactNode; className?: string; index?: number; as?: ElementType }) {
  const stagger = index === undefined ? {} : { "data-reveal-d": String(Math.min(Math.max(index, 0), 6)) };
  return (
    <Tag suppressHydrationWarning className={className} data-reveal="" {...stagger}>
      {children}
    </Tag>
  );
}
