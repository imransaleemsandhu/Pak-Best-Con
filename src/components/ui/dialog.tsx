"use client";

import { useState } from "react";
import { AlertDialog as AD, Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const overlayClass = "fixed inset-0 z-[var(--z-overlay)] bg-black/45 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out";

interface DialogContentProps extends Omit<ComponentProps<typeof D.Content>, "title"> {
  title: ReactNode;
  description?: ReactNode;
  hideTitle?: boolean;
  size?: "sm" | "md" | "lg";
}

/** Centered modal: focus trap, Escape, outside click, scroll lock — all handled by Radix. */
export function DialogContent({ title, description, hideTitle, size = "md", className, children, ...props }: DialogContentProps) {
  const width = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl" }[size];
  return (
    <D.Portal>
      <D.Overlay className={overlayClass} />
      <D.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-[var(--z-dialog)] flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-pop data-[state=open]:animate-pop-in data-[state=closed]:animate-fade-out",
          width,
          className,
        )}
        {...(description ? {} : { "aria-describedby": undefined })}
        {...props}
      >
        <div className={cn("flex items-start justify-between gap-4 border-b border-line px-5 py-4", hideTitle && "sr-only")}>
          <div>
            <D.Title className="font-display text-lg font-semibold text-ink">{title}</D.Title>
            {description && <D.Description className="mt-1 text-sm text-muted">{description}</D.Description>}
          </div>
          <D.Close asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Close dialog" className="-mr-2 -mt-1">
              <X />
            </Button>
          </D.Close>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </D.Content>
    </D.Portal>
  );
}

interface SheetContentProps extends Omit<ComponentProps<typeof D.Content>, "title"> {
  title: ReactNode;
  side?: "right" | "left";
  footer?: ReactNode;
}

/** Side drawer (cart, mobile navigation, filters). */
export function SheetContent({ title, side = "right", footer, className, children, ...props }: SheetContentProps) {
  return (
    <D.Portal>
      <D.Overlay className={overlayClass} />
      <D.Content
        aria-describedby={undefined}
        className={cn(
          "fixed inset-y-0 z-[var(--z-dialog)] flex w-[min(26.25rem,92vw)] flex-col bg-white shadow-pop outline-none",
          side === "right"
            ? "right-0 data-[state=open]:animate-slide-in-right data-[state=closed]:animate-slide-out-right"
            : "left-0 data-[state=open]:animate-slide-in-left data-[state=closed]:animate-slide-out-left",
          className,
        )}
        {...props}
      >
        <div className="flex min-h-[4.5rem] shrink-0 items-center justify-between gap-3 border-b border-line px-[1.375rem] py-3">
          <D.Title className="font-display text-xl font-semibold text-ink">{title}</D.Title>
          <D.Close asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Close" className="-mr-2">
              <X />
            </Button>
          </D.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-white p-[1.375rem] pb-[max(1.375rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </D.Content>
    </D.Portal>
  );
}

interface ConfirmDialogProps {
  trigger?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => unknown;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  pending?: boolean;
}

/** Confirmation for destructive or irreversible actions. */
export function ConfirmDialog({ trigger, title, description, confirmLabel = "Confirm", tone = "danger", onConfirm, open, onOpenChange, pending }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [innerOpen, setInnerOpen] = useState(false);
  const isOpen = open ?? innerOpen;
  const setOpen = (o: boolean) => {
    if (busy) return;
    setInnerOpen(o);
    onOpenChange?.(o);
  };
  return (
    <AD.Root open={isOpen} onOpenChange={setOpen}>
      {trigger && <AD.Trigger asChild>{trigger}</AD.Trigger>}
      <AD.Portal>
        <AD.Overlay className={overlayClass} />
        <AD.Content className="fixed left-1/2 top-1/2 z-[var(--z-dialog)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-lg)] border border-line bg-white p-6 shadow-pop data-[state=open]:animate-pop-in">
          <AD.Title className="font-display text-lg font-semibold text-ink">{title}</AD.Title>
          <AD.Description className={description ? "mt-2 text-sm leading-relaxed text-ink-soft" : "sr-only"}>{description ?? "Please confirm this action."}</AD.Description>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AD.Cancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AD.Cancel>
            <AD.Action asChild>
              <Button
                variant={tone === "danger" ? "danger" : "primary"}
                loading={pending || busy}
                onClick={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    await onConfirm();
                  } finally {
                    setBusy(false);
                  }
                  setInnerOpen(false);
                  onOpenChange?.(false);
                }}
              >
                {confirmLabel}
              </Button>
            </AD.Action>
          </div>
        </AD.Content>
      </AD.Portal>
    </AD.Root>
  );
}
