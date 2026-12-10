import Image from "next/image";
import { LOGO } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * The official PakBestCon logo (artwork from Related Material/Logo.pdf, unchanged). Every page uses this component.
 * `light`: the original on white/light surfaces. `dark`: the same artwork with a white keyline for navy surfaces.
 * Pass `decorative` when a visible name sits next to it (empty alt, no duplicate announcement).
 */
export function Logo({ variant = "light", className, priority, decorative }: { variant?: "light" | "dark"; className?: string; priority?: boolean; decorative?: boolean }) {
  const art = LOGO[variant];
  return <Image src={art.src} alt={decorative ? "" : LOGO.alt} width={art.width} height={art.height} priority={priority} className={cn("w-auto", className)} />;
}
