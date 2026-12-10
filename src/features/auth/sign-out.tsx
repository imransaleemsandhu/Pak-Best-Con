"use client";

import { useTransition, type ReactNode } from "react";
import { adminSignOutAction, signOutAction } from "@/features/auth/actions";

/** Client-side data that belongs to the signed-in browser session. */
const CLIENT_KEYS = ["pbc:wishlist"];

/**
 * Sign out: the server deletes the session (the token is invalid everywhere) and clears the cookies; the browser
 * then drops client-side user data and *replaces* the current page with the login page. A full navigation discards
 * the client router cache and the replaced history entry, so Back cannot show the dashboard again — and every
 * protected page re-checks the (now deleted) session on the server.
 */
export function useSignOut(area: "CUSTOMER" | "ADMIN") {
  const [pending, start] = useTransition();
  const signOut = () =>
    start(async () => {
      let target = area === "ADMIN" ? "/admin/login" : "/login";
      try {
        target = (await (area === "ADMIN" ? adminSignOutAction() : signOutAction())).redirectTo;
      } finally {
        try {
          for (const key of CLIENT_KEYS) window.localStorage.removeItem(key);
          window.sessionStorage.clear();
        } catch {
          // Storage can be unavailable (private mode); nothing to clear then.
        }
        window.location.replace(target);
      }
    });
  return { signOut, pending };
}

export function SignOutButton({ area, className, children }: { area: "CUSTOMER" | "ADMIN"; className?: string; children: ReactNode }) {
  const { signOut, pending } = useSignOut(area);
  return (
    <button type="button" onClick={signOut} disabled={pending} aria-busy={pending} className={className}>
      {children}
    </button>
  );
}
