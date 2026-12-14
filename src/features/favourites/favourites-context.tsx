"use client";

import { Heart } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { WISHLIST_MAX } from "@/lib/validation/favourites";
import { mergeFavouritesAction, toggleFavouriteAction } from "./actions";

/**
 * Wishlist state for the storefront.
 * - Signed in: saved on the server (Favourite rows), updated optimistically.
 * - Guest: kept in this browser (localStorage), so the heart works without an account.
 * - On sign-in, a guest list is merged into the account once and then cleared from the browser.
 */
interface FavouritesValue {
  ids: ReadonlySet<string>;
  signedIn: boolean;
  /** False until a guest list has been read from the browser (avoids flashing an empty wishlist). */
  ready: boolean;
  toggle: (productId: string, productName: string) => Promise<void>;
}

const STORAGE_KEY = "pbc:wishlist";
const Ctx = createContext<FavouritesValue | null>(null);

// ── Guest wishlist: localStorage as an external store (shared across tabs via the "storage" event) ──
const listeners = new Set<() => void>();
const EMPTY: readonly string[] = [];
let cache: { raw: string | null; ids: readonly string[] } | null = null;

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Stable snapshot: the same array instance until the stored value changes. */
function getGuestSnapshot(): readonly string[] {
  const raw = readRaw();
  if (cache?.raw === raw) return cache.ids;
  let ids: readonly string[] = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 40).slice(0, WISHLIST_MAX);
  } catch {
    // Corrupt value: treat as empty.
  }
  cache = { raw, ids };
  return ids;
}

/** Server render / hydration: the browser list is not known yet. */
const getGuestServerSnapshot = (): null => null;

function writeGuestIds(ids: Iterable<string>): void {
  const list = [...ids];
  try {
    if (list.length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode, quota): nothing is persisted.
  }
  listeners.forEach((l) => l());
}

function withToggled(ids: ReadonlySet<string>, id: string, on: boolean): Set<string> {
  const next = new Set(ids);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}

export function FavouritesProvider({ initialIds, signedIn, children }: { initialIds: string[]; signedIn: boolean; children: ReactNode }) {
  // Signed in: server ids, reset whenever the layout provides a new list (sign-in, sign-out, refresh).
  const [serverIds, setServerIds] = useState<ReadonlySet<string>>(() => new Set(initialIds));
  const [seenInitial, setSeenInitial] = useState(initialIds);
  if (seenInitial !== initialIds) {
    setSeenInitial(initialIds);
    setServerIds(new Set(initialIds));
  }

  const guestList = useSyncExternalStore(subscribe, getGuestSnapshot, getGuestServerSnapshot);
  const guestIds = useMemo<ReadonlySet<string>>(() => new Set(guestList ?? EMPTY), [guestList]);

  const ids = signedIn ? serverIds : guestIds;
  const ready = signedIn || guestList !== null;

  // After sign-in, merge a guest list left in this browser into the account once, then clear it.
  const merging = useRef(false);
  useEffect(() => {
    if (!signedIn || !guestList?.length || merging.current) return;
    merging.current = true;
    void mergeFavouritesAction([...guestList]).then((res) => {
      merging.current = false;
      if (!res.ok) return; // Keep the browser list; the merge is retried on the next page load.
      setServerIds(new Set(res.data.ids));
      writeGuestIds([]);
      toast.success("Wishlist saved to your account");
    });
  }, [signedIn, guestList]);

  const toggle = useCallback(
    async (productId: string, productName: string) => {
      const had = ids.has(productId);
      if (!had && ids.size >= WISHLIST_MAX) {
        toast.error("Your wishlist is full", { description: `Remove an item to save more than ${WISHLIST_MAX}.` });
        return;
      }

      if (!signedIn) {
        writeGuestIds(withToggled(ids, productId, !had));
        toast.success(had ? "Removed from wishlist" : "Saved to wishlist", {
          description: productName,
          action: had ? undefined : { label: "View wishlist", href: "/wishlist" },
        });
        return;
      }

      // Optimistic and recoverable: revert if the server rejects.
      setServerIds((s) => withToggled(s, productId, !had));
      const res = await toggleFavouriteAction(productId);
      if (!res.ok) {
        setServerIds((s) => withToggled(s, productId, had));
        toast.error("Could not update your wishlist", { description: res.error });
        return;
      }
      toast.success(res.data.favourited ? "Saved to wishlist" : "Removed from wishlist", { description: productName });
    },
    [ids, signedIn],
  );

  const value = useMemo(() => ({ ids, signedIn, ready, toggle }), [ids, signedIn, ready, toggle]);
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
        // The button sits on top of a product link: never navigate, only toggle.
        e.preventDefault();
        e.stopPropagation();
        void toggle(productId, productName);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-2 transition-[color,background-color,transform] active:scale-90 motion-reduce:active:scale-100",
        withLabel ? "h-11 rounded-[var(--radius-md)] border border-line-strong bg-white px-4 text-sm font-medium text-ink hover:bg-mist" : "size-11 rounded-full bg-white/90 text-ink hover:bg-white",
        className,
      )}
    >
      <Heart className={cn("size-[1.125rem] transition-colors", on ? "fill-danger text-danger" : "text-ink-soft")} aria-hidden />
      {withLabel && (on ? "Saved" : "Save")}
    </button>
  );
}
