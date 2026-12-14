import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] font-display font-[var(--button-weight,500)] tracking-[-0.011em] transition-[background-color,color,box-shadow,transform,border-color] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white shadow-[var(--shadow-xs)] hover:bg-brand-strong",
        secondary: "border border-line-strong bg-white text-ink hover:border-ink hover:bg-mist",
        ghost: "text-ink hover:bg-cloud",
        subtle: "bg-brand-soft text-brand-strong hover:bg-brand/15",
        accent: "bg-brand-soft text-brand-strong ring-1 ring-inset ring-brand/15 hover:bg-signal/60",
        dark: "bg-ink text-white hover:bg-brand-deep",
        /** On night surfaces: white button, ink text. */
        inverse: "bg-white text-ink hover:bg-brand-soft",
        /** Secondary action that should not compete: neutral grey fill. */
        quiet: "bg-tile text-ink hover:bg-ink hover:text-white",
        whatsapp: "bg-whatsapp text-white hover:bg-whatsapp-strong",
        danger: "bg-danger text-white hover:bg-danger-strong",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-sm [&_svg]:size-4",
        md: "h-11 px-6 text-[0.9375rem] [&_svg]:size-[1.125rem]",
        lg: "h-13 px-7 text-base [&_svg]:size-5",
        icon: "size-11 [&_svg]:size-5",
        "icon-sm": "size-9 [&_svg]:size-4",
      },
      block: { true: "w-full" },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export function Button({ className, variant, size, block, asChild, loading, disabled, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
}
