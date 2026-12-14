import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Secondary navigation as text ("View all products →"): underlined on hover, arrow nudges. Used instead of a button
 * wherever the action is "go and look", so buttons stay reserved for doing something (add to cart, submit, pay).
 */
export function ArrowLink({ href, children, tone = "ink", className }: { href: string; children: ReactNode; tone?: "ink" | "light"; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold underline-offset-[6px] hover:underline",
        tone === "ink" ? "text-ink decoration-ink/30" : "text-white decoration-white/40",
        className,
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
    </Link>
  );
}
