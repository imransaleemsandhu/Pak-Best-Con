import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const controlClass =
  "w-full rounded-[var(--radius-md)] border border-line-strong bg-white text-ink placeholder:text-muted transition-[border-color,box-shadow] duration-[250ms] hover:border-ink/40 focus-visible:border-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink/10 disabled:cursor-not-allowed disabled:bg-mist disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/20";

export interface InputProps extends ComponentProps<"input"> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function Input({ className, leading, trailing, ...props }: InputProps) {
  if (!leading && !trailing) return <input className={cn(controlClass, "h-[var(--control-h,2.75rem)] px-3.5 text-[0.9375rem]", className)} {...props} />;
  return (
    <div className="relative">
      {leading && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted [&_svg]:size-[1.125rem]">{leading}</span>}
      <input className={cn(controlClass, "h-[var(--control-h,2.75rem)] px-3.5 text-[0.9375rem]", leading && "pl-10", trailing && "pr-11", className)} {...props} />
      {trailing && <span className="absolute inset-y-0 right-1 flex items-center">{trailing}</span>}
    </div>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlClass, "min-h-32 px-3.5 py-3 text-[0.9375rem] leading-relaxed", className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium text-ink", className)} {...props} />;
}
