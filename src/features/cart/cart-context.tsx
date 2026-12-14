"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import type { CartView } from "@/services/cart";
import { addToCartAction, changeCartVariantAction, removeCartItemAction, setCartQuantityAction } from "./actions";

interface CartContextValue {
  cart: CartView;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  pending: boolean;
  /** Item ids currently being updated (for per-line loading feedback). */
  busyIds: ReadonlySet<string>;
  add: (variantId: string, quantity: number, productName: string, sizeSystem?: string | null) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  changeVariant: (itemId: string, variantId: string) => Promise<void>;
  remove: (itemId: string, productName: string) => Promise<void>;
  replace: (cart: CartView) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ initialCart, children }: { initialCart: CartView; children: ReactNode }) {
  const [cart, setCart] = useState(initialCart);
  // Server re-renders (router.refresh, sign-in merge, order placed) supply a fresh cart.
  const [lastInitial, setLastInitial] = useState(initialCart);
  if (initialCart !== lastInitial) {
    setLastInitial(initialCart);
    setCart(initialCart);
  }
  const [isOpen, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  const withBusy = useCallback(async <T,>(id: string, fn: () => Promise<T>) => {
    setBusyIds((s) => new Set(s).add(id));
    try {
      return await fn();
    } finally {
      setBusyIds((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  }, []);

  const add = useCallback(async (variantId: string, quantity: number, productName: string, sizeSystem?: string | null) => {
    const res = await addToCartAction(variantId, quantity, sizeSystem ?? null);
    if (!res.ok) {
      toast.error("Could not add to cart", { description: res.error });
      return false;
    }
    startTransition(() => setCart(res.data.cart));
    // Opening the drawer is the confirmation; a success toast would cover the drawer (full-width on phones).
    if (res.data.adjusted) toast.info("Quantity adjusted to available stock", { description: productName });
    setOpen(true);
    return true;
  }, []);

  const setQuantity = useCallback(
    (itemId: string, quantity: number) =>
      withBusy(itemId, async () => {
        const res = await setCartQuantityAction(itemId, quantity);
        if (!res.ok) return void toast.error("Could not update quantity", { description: res.error });
        setCart(res.data.cart);
        if (res.data.adjusted) toast.info("Quantity limited to available stock");
      }),
    [withBusy],
  );

  const changeVariant = useCallback(
    (itemId: string, variantId: string) =>
      withBusy(itemId, async () => {
        const res = await changeCartVariantAction(itemId, variantId);
        if (!res.ok) return void toast.error("Could not change option", { description: res.error });
        setCart(res.data);
      }),
    [withBusy],
  );

  const remove = useCallback(
    (itemId: string, productName: string) =>
      withBusy(itemId, async () => {
        const res = await removeCartItemAction(itemId);
        if (!res.ok) return void toast.error("Could not remove item", { description: res.error });
        setCart(res.data);
        toast.success("Removed from cart", { description: productName });
      }),
    [withBusy],
  );

  const value = useMemo(
    () => ({ cart, isOpen, setOpen, pending, busyIds, add, setQuantity, changeVariant, remove, replace: setCart }),
    [cart, isOpen, pending, busyIds, add, setQuantity, changeVariant, remove],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
