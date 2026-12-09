"use client";

import { Heart } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { toggleFavouriteAction } from "./actions";

interface FavouritesValue {
  ids: ReadonlySet<string>;
  signedIn: boolean;
  toggle: (productId: string, productName: string) => Promise<void>;
}

const Ctx = createContext<FavouritesValue | null>(null);

export function FavouritesProvider({ initialIds, signedIn, children }: { initialIds: string[]; signedIn: boolean; children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set(initialIds));
  const toggle = useCallback(
    async (productId: string, productName: string) => {
      if (!signedIn) {
        toast.info("Sign in to save favourites", { action: { label: "Sign in", href: `/login?next=${encodeURIComponent(window.location.pathname)}` } });
        return;
      }
      // Optimistic and recoverable: revert if the server rejects.
      const had = ids.has(productId);
      setIds((s) => {
        const n = new Set(s);
        if (had) n.delete(productId);
        else n.add(productId);
        return n;
      });
      const res = await toggleFavouriteAction(productId);
      if (!res.ok) {
        setIds((s) => {
          const n = new Set(s);
          if (had) n.add(productId);
          else n.delete(productId);
          return n;
        });
        toast.error("Could not update favourites", { description: res.error });
        return;
      }
      toast.success(res.data.favourited ? "Saved to favourites" : "Removed from favourites", { description: productName });
    },
    [ids, signedIn],
  );
  const value = useMemo(() => ({ ids, signedIn, toggle }), [ids, signedIn, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFavourites(): FavouritesValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFavourites must be used inside <FavouritesProvider>");
  return ctx;
}

export function FavouriteButton({ productId, productName, className, withLabel }: { productId: string; productName: string; className?: string; withLabel?: boolean }) {
  const { ids, toggle } = useFavourites();
  const on = ids.has(productId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggle(productId, productName);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${productName} from favourites` : `Save ${productName} to favourites`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] transition-[color,background-color,transform] active:scale-90",
        withLabel ? "h-11 border border-line-strong bg-white px-4 text-sm font-medium text-ink hover:bg-mist" : "size-11 rounded-[var(--radius-md)] bg-white/85 text-ink hover:bg-white",
        className,
      )}
    >
      <Heart className={cn("size-[1.125rem] transition-colors", on ? "fill-danger text-danger" : "text-ink-soft")} aria-hidden />
      {withLabel && (on ? "Saved" : "Save")}
    </button>
  );
}
