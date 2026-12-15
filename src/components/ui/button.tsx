import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Buttons follow the "Luxe" theme: ink primary that turns accent on hover and lifts 2px, outlined secondary that fills
 * with ink, white "inverse" for dark surfaces, accent fill for one emphasised action. Case, tracking and heights come
 * from CSS variables, so the storefront gets the theme's uppercase 48–52px buttons and the admin its compact ones.
 */
export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-[var(--radius-md)] border-[1.5px] border-transparent font-sans font-[var(--button-weight,500)] [text-transform:var(--btn-case,none)] tracking-[var(--btn-tracking,0)] transition-[background-color,color,box-shadow,transform,border-color] duration-300 ease-[var(--ease-out-soft)] disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55 [&_svg]:shrink-0 motion-reduce:transform-none",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-brand hover:text-white hover:-translate-y-0.5 hover:shadow-lift",
        secondary: "border-ink bg-transparent text-ink hover:bg-ink hover:text-white",
        ghost: "border-0 text-ink hover:bg-mist",
        subtle: "bg-brand-soft text-brand-strong hover:bg-brand hover:text-white",
        accent: "bg-brand text-white hover:bg-ink hover:text-white hover:-translate-y-0.5",
        dark: "bg-ink text-white hover:bg-brand hover:text-white hover:-translate-y-0.5 hover:shadow-lift",
        /** On ink surfaces: white button, ink text, accent on hover (theme .btn-light). */
        inverse: "bg-white text-ink hover:bg-brand hover:text-white",
        /** Secondary action that should not compete: neutral fill. */
        quiet: "bg-mist text-ink hover:bg-ink hover:text-white",
        whatsapp: "bg-whatsapp text-white hover:bg-whatsapp-strong",
        danger: "bg-danger text-white hover:bg-danger-strong",
        link: "h-auto border-0 px-0 text-brand underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-[var(--btn-h-sm,2.25rem)] px-[1.125rem] text-[length:var(--btn-text-sm,0.875rem)] [&_svg]:size-4",
        md: "h-[var(--btn-h-md,2.75rem)] px-6 text-[length:var(--btn-text-md,0.9375rem)] [&_svg]:size-[1.125rem]",
        lg: "h-[var(--btn-h-lg,3rem)] px-[1.875rem] text-[length:var(--btn-text-md,1rem)] [&_svg]:size-5",
        icon: "size-11 rounded-[var(--icon-btn-radius,var(--radius-md))] border-0 [&_svg]:size-[1.3125rem]",
        "icon-sm": "size-9 rounded-[var(--icon-btn-radius,var(--radius-md))] border-0 [&_svg]:size-4",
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
