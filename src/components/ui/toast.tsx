"use client";

import { Toast as T } from "radix-ui";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  description?: ReactNode;
  action?: { label: string; href?: string; onClick?: () => void };
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(tone: Tone, title: string, opts: Omit<ToastItem, "id" | "tone" | "title"> = {}) {
  items = [...items.slice(-3), { id: nextId++, tone, title, ...opts }];
  emit();
}

/** Imperative toast API: toast.success("Profile saved."). Announced to screen readers via Radix live region. */
export const toast = {
  success: (title: string, opts?: Omit<ToastItem, "id" | "tone" | "title">) => push("success", title, opts),
  error: (title: string, opts?: Omit<ToastItem, "id" | "tone" | "title">) => push("error", title, opts),
  info: (title: string, opts?: Omit<ToastItem, "id" | "tone" | "title">) => push("info", title, opts),
};

function remove(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
const iconColors = { success: "text-success", error: "text-danger", info: "text-brand" };

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => items,
    () => items,
  );
  return (
    <T.Provider swipeDirection="left" duration={4500}>
      {list.map((t) => {
        const Icon = icons[t.tone];
        return (
          <T.Root
            key={t.id}
            type={t.tone === "error" ? "foreground" : "background"}
            onOpenChange={(open) => !open && remove(t.id)}
            className="pointer-events-auto flex w-full items-start gap-3 rounded-[var(--radius-md)] border border-line bg-white p-4 shadow-pop data-[state=open]:animate-pop-in data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[state=closed]:opacity-0 data-[swipe=end]:opacity-0 transition-opacity"
          >
            <Icon className={cn("mt-0.5 size-5 shrink-0", iconColors[t.tone])} aria-hidden />
            <div className="min-w-0 flex-1">
              <T.Title className="text-sm font-semibold text-ink">{t.title}</T.Title>
              {t.description && <T.Description className="mt-0.5 text-sm text-muted">{t.description}</T.Description>}
              {t.action && (
                <T.Action altText={t.action.label} asChild>
                  {t.action.href ? (
                    <a href={t.action.href} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                      {t.action.label}
                    </a>
                  ) : (
                    <button type="button" onClick={t.action.onClick} className="mt-2 text-sm font-semibold text-brand hover:underline">
                      {t.action.label}
                    </button>
                  )}
                </T.Action>
              )}
            </div>
            <T.Close aria-label="Dismiss notification" className="-m-1 rounded-md p-1 text-muted hover:bg-cloud hover:text-ink">
              <X className="size-4" />
            </T.Close>
          </T.Root>
        );
      })}
      {/* Left side: the cart drawer (and its checkout button) and the WhatsApp button live on the right.
          Phones: top of the screen, clear of the bottom action bars and the on-screen keyboard. */}
      <T.Viewport className="pointer-events-none fixed left-0 top-0 z-[var(--z-toast)] flex w-full max-w-sm flex-col gap-2 p-4 pt-[max(1rem,env(safe-area-inset-top))] outline-none sm:bottom-0 sm:top-auto sm:flex-col-reverse sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pt-4" />
    </T.Provider>
  );
}
